const { parseResume } = require('../services/parser');
const { analyzeResume } = require('../services/aiService');
const { Resume, Analysis, Skill, JobRecommendation } = require('../models');
const fs = require('fs');

exports.uploadAndAnalyze = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { jobDescription } = req.body;
    const userId = req.user.id;
    const filePath = req.file.path;
    const originalName = req.file.originalname;

    // 1. Extract text from PDF / DOCX
    let extractedText = '';
    try {
      extractedText = await parseResume(filePath, req.file.mimetype);
    } catch (parseErr) {
      // Clean up file if parsing fails
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      return res.status(400).json({ message: 'Failed to parse resume file', error: parseErr.message });
    }

    // 2. Perform AI analysis (validates resume authenticity & compares with jobDescription if provided)
    let aiData;
    try {
      aiData = await analyzeResume(extractedText, jobDescription);
    } catch (aiErr) {
      // Clean up file if AI fails
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      return res.status(aiErr.statusCode || 500).json({ message: aiErr.message || 'AI Analysis failed', error: aiErr.message });
    }

    // 2b. Reject non-resume documents (e.g. bills, invoices, tickets, templates)
    if (!aiData.isResume) {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      return res.status(422).json({
        isResume: false,
        documentType: aiData.documentType || 'Non-Resume Document',
        message:
          aiData.nonResumeReason ||
          'The uploaded file does not appear to be a resume or CV. Please upload a valid resume containing your experience, education, and skills.'
      });
    }

    // 3. Save Resume record to DB
    const resume = await Resume.create({
      userId,
      resumeName: originalName,
      resumePath: filePath
    });

    // 4. Save Analysis record to DB
    const analysis = await Analysis.create({
      resumeId: resume.id,
      atsScore: aiData.atsScore || 0,
      grammarScore: aiData.grammarScore || 0,
      keywordScore: aiData.keywordScore || 0,
      overallScore: aiData.overallScore || 0,
      feedback: aiData.feedback || '',
      summary: aiData.summary || '',
      weakAreas: JSON.stringify(aiData.weakAreas || []),
      strongSkills: JSON.stringify(aiData.strongSkills || []),
      suggestions: JSON.stringify(aiData.suggestions || []),
      recommendedCourses: JSON.stringify(aiData.recommendedCourses || [])
    });

    // 5 & 6. Save Skills and Job Recommendations concurrently
    const bulkOps = [];
    if (Array.isArray(aiData.skills) && aiData.skills.length > 0) {
      const skillsToCreate = aiData.skills.map(s => ({
        analysisId: analysis.id,
        skillName: s.name,
        status: s.status === 'matched' ? 'matched' : 'missing'
      }));
      bulkOps.push(Skill.bulkCreate(skillsToCreate));
    }

    if (Array.isArray(aiData.jobRecommendations) && aiData.jobRecommendations.length > 0) {
      const recsToCreate = aiData.jobRecommendations.map(r => ({
        analysisId: analysis.id,
        jobRole: r.jobRole,
        matchPercentage: r.matchPercentage || 0,
        salaryRange: r.salaryRange || ''
      }));
      bulkOps.push(JobRecommendation.bulkCreate(recsToCreate));
    }

    if (bulkOps.length > 0) {
      await Promise.all(bulkOps);
    }

    res.status(201).json({
      message: 'Resume uploaded and analyzed successfully',
      resumeId: resume.id,
      analysisId: analysis.id,
      analysis: {
        ...aiData,
        id: analysis.id,
        resumeId: resume.id,
        resumeName: originalName,
        createdAt: analysis.createdAt
      }
    });
  } catch (error) {
    // Clean up uploaded file in case of general error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'Internal Server Error during upload & analysis', error: error.message });
  }
};

exports.getResumeHistory = async (req, res) => {
  try {
    const resumes = await Resume.findAll({
      where: { userId: req.user.id },
      attributes: ['id', 'resumeName', 'createdAt'],
      include: [
        {
          model: Analysis,
          attributes: ['id', 'atsScore', 'grammarScore', 'keywordScore', 'overallScore', 'createdAt'],
          limit: 1,
          order: [['createdAt', 'DESC']]
        }
      ],
      order: [['createdAt', 'DESC']]
    });
    res.json({ resumes });
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving history', error: error.message });
  }
};

exports.getAnalysisDetails = async (req, res) => {
  try {
    const { analysisId } = req.params;

    const analysis = await Analysis.findOne({
      where: { id: analysisId },
      include: [
        {
          model: Resume,
          where: { userId: req.user.id } // Secure checking
        },
        { model: Skill },
        { model: JobRecommendation }
      ]
    });

    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    // Parse JSON text columns before returning
    const responseData = {
      id: analysis.id,
      resumeId: analysis.resumeId,
      resumeName: analysis.Resume.resumeName,
      atsScore: analysis.atsScore,
      grammarScore: analysis.grammarScore,
      keywordScore: analysis.keywordScore,
      overallScore: analysis.overallScore,
      feedback: analysis.feedback,
      summary: analysis.summary,
      weakAreas: JSON.parse(analysis.weakAreas || '[]'),
      strongSkills: JSON.parse(analysis.strongSkills || '[]'),
      suggestions: JSON.parse(analysis.suggestions || '[]'),
      recommendedCourses: JSON.parse(analysis.recommendedCourses || '[]'),
      skills: analysis.Skills.map(s => ({ name: s.skillName, status: s.status })),
      jobRecommendations: analysis.JobRecommendations.map(j => ({
        jobRole: j.jobRole,
        matchPercentage: j.matchPercentage,
        salaryRange: j.salaryRange
      })),
      createdAt: analysis.createdAt
    };

    res.json({ analysis: responseData });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching analysis details', error: error.message });
  }
};

exports.deleteResume = async (req, res) => {
  try {
    const { id } = req.params;
    const resume = await Resume.findOne({
      where: { id, userId: req.user.id }
    });

    if (!resume) {
      return res.status(404).json({ message: 'Resume version not found' });
    }

    // Delete local file if it exists
    if (fs.existsSync(resume.resumePath)) {
      fs.unlinkSync(resume.resumePath);
    }

    await resume.destroy();
    res.json({ message: 'Resume version and associated reports deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting resume', error: error.message });
  }
};

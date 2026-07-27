const axios = require('axios');
require('dotenv').config();

/**
 * Analyzes resume text (and optional job description) using Gemini API.
 * Falls back to mock data if the API key is missing or fails.
 * @param {string} resumeText - Extracted resume text.
 * @param {string} [jobDescription] - Optional job description to compare against.
 * @returns {Promise<object>} - Structured analysis results.
 */
async function analyzeResume(resumeText, jobDescription = '') {
  const apiKey = process.env.GEMINI_API_KEY;

  const prompt = `
    You are an expert ATS (Applicant Tracking System) and professional career coach.
    Analyze the following resume text. If a job description is provided, compare the resume against the job description.
    
    Resume Text:
    """
    ${resumeText}
    """

    ${jobDescription ? `Job Description to match against:\n"""\n${jobDescription}\n"""` : ''}

    Provide a thorough, professional assessment. Respond ONLY with a valid, clean JSON object. Do not include markdown code block formatting (such as \`\`\`json). The JSON must have exactly this structure:
    {
      "atsScore": 75, // integer 0-100
      "grammarScore": 85, // integer 0-100
      "keywordScore": 70, // integer 0-100
      "overallScore": 77, // integer 0-100
      "feedback": "Detailed overall feedback about the resume structure, impact, and presentation.",
      "summary": "A brief summary of the candidate's profile based on the resume.",
      "weakAreas": ["List 2-4 weak areas or areas of improvement in the resume content/format."],
      "strongSkills": ["List 3-5 strong skills identified in the resume."],
      "suggestions": ["List 3-5 specific, actionable tips to improve the resume or career readiness."],
      "recommendedCourses": ["List 2-4 course/skill recommendations on platforms like Coursera, Udemy, or LinkedIn Learning based on gaps."],
      "skills": [
        // Identify key technical and soft skills. Mark status as 'matched' if found in resume, or 'missing' if missing but expected for the career/job description.
        { "name": "React.js", "status": "matched" },
        { "name": "Docker", "status": "missing" }
      ],
      "jobRecommendations": [
        // List 3 job role recommendations matching the candidate's profile.
        { "jobRole": "Software Engineer", "matchPercentage": 85, "salaryRange": "$85,000 - $115,000" },
        { "jobRole": "Frontend Developer", "matchPercentage": 90, "salaryRange": "$75,000 - $100,000" },
        { "jobRole": "Full Stack Developer", "matchPercentage": 80, "salaryRange": "$90,000 - $125,000" }
      ]
    }
  `;

  if (!apiKey) {
    console.warn('GEMINI_API_KEY is not defined. Returning mock analysis data.');
    return getMockAnalysis(resumeText, jobDescription);
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
    const response = await axios.post(url, {
      contents: [{ parts: [{ text: prompt }] }]
    });

    const candidateText = response.data.candidates[0].content.parts[0].text;
    
    // Clean code block ticks if AI outputs them
    let cleanJsonString = candidateText.trim();
    if (cleanJsonString.startsWith('```')) {
      cleanJsonString = cleanJsonString.replace(/^```json/, '').replace(/^```/, '').replace(/```$/, '').trim();
    }

    const result = JSON.parse(cleanJsonString);
    return result;
  } catch (error) {
    console.error('Error with Gemini API:', error.message);
    console.log('Falling back to simulated mock analysis...');
    return getMockAnalysis(resumeText, jobDescription);
  }
}

/**
 * Returns mock analysis data based on keywords in the text.
 */
function getMockAnalysis(resumeText, jobDescription) {
  // Simple heuristic parsing to make mock data look realistic
  const lowerText = resumeText.toLowerCase();
  
  const potentialSkills = [
    { name: 'JavaScript', keywords: ['javascript', 'js', 'es6'] },
    { name: 'React.js', keywords: ['react', 'reactjs'] },
    { name: 'Node.js', keywords: ['node', 'nodejs', 'express'] },
    { name: 'Python', keywords: ['python', 'py'] },
    { name: 'MySQL', keywords: ['mysql', 'sql', 'database'] },
    { name: 'Docker', keywords: ['docker', 'kubernetes', 'containers'] },
    { name: 'Git', keywords: ['git', 'github', 'version control'] },
    { name: 'HTML/CSS', keywords: ['html', 'css', 'sass', 'tailwind'] },
    { name: 'TypeScript', keywords: ['typescript', 'ts'] },
    { name: 'AWS', keywords: ['aws', 'cloud', 'amazon'] }
  ];

  const skills = [];
  potentialSkills.forEach(s => {
    const matched = s.keywords.some(k => lowerText.includes(k));
    skills.push({
      name: s.name,
      status: matched ? 'matched' : 'missing'
    });
  });

  const matchedCount = skills.filter(s => s.status === 'matched').length;
  const matchPct = Math.round((matchedCount / skills.length) * 100);
  
  const atsScore = Math.min(Math.max(matchPct + 20, 45), 95);
  const grammarScore = 88;
  const keywordScore = Math.min(matchPct + 10, 90);
  const overallScore = Math.round((atsScore + grammarScore + keywordScore) / 3);

  const matchedList = skills.filter(s => s.status === 'matched').map(s => s.name);
  const missingList = skills.filter(s => s.status === 'missing').map(s => s.name);

  return {
    atsScore,
    grammarScore,
    keywordScore,
    overallScore,
    feedback: `The resume has been evaluated successfully. It displays a strong foundation in: ${matchedList.slice(0, 3).join(', ')}. ${jobDescription ? 'Comparison against the provided job description indicates some key alignment, but optimization is recommended.' : ''}`,
    summary: `Profile shows experience with technologies including ${matchedList.join(', ')}.`,
    weakAreas: [
      missingList.length > 0 ? `Lacks explicitly demonstrated knowledge in ${missingList.slice(0, 2).join(', ')}.` : 'Lacks modern containerization experience.',
      'Project impact metrics could be more quantified (e.g., using "% improvement" or "hours saved").'
    ],
    strongSkills: matchedList.length > 0 ? matchedList : ['Basic Programming', 'Communication'],
    suggestions: [
      'Add quantifiable achievements to project bullet points.',
      'Incorporate keywords from the target job descriptions directly in your experience section.',
      'Ensure a professional header with links to LinkedIn and GitHub.'
    ],
    recommendedCourses: [
      `Complete specialization courses on ${missingList[0] || 'Cloud Architecture'} on Coursera/Udemy.`,
      'Read "Cracking the Coding Interview" or study advanced system design patterns.'
    ],
    skills,
    jobRecommendations: [
      { jobRole: 'Full Stack Developer', matchPercentage: Math.max(overallScore - 5, 50), salaryRange: '$85,000 - $115,000' },
      { jobRole: 'Software Engineer', matchPercentage: Math.max(overallScore, 50), salaryRange: '$90,000 - $120,000' },
      { jobRole: 'Frontend Engineer', matchPercentage: Math.max(overallScore + 5, 50), salaryRange: '$80,000 - $105,000' }
    ]
  };
}

module.exports = { analyzeResume };

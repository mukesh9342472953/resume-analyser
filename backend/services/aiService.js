const axios = require('axios');
const https = require('https');
const crypto = require('crypto');
require('dotenv').config();

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = ['gemini-3.5-flash', 'gemini-3-flash-preview', 'gemini-flash-latest'];
const MAX_RESUME_CHARS = 8000;
const MAX_JD_CHARS = 4000;
const MAX_CACHE_ENTRIES = 50;

// Keep-alive HTTP client reuses TLS sockets across requests for lower latency
const geminiClient = axios.create({
  httpsAgent: new https.Agent({ keepAlive: true, maxSockets: 10 }),
  timeout: 25000
});

// In-memory LRU cache keyed by SHA-256 of normalized resume + JD
const analysisCache = new Map();

function getCacheKey(text, jd) {
  return crypto.createHash('sha256').update(`${text}\n---\n${jd}`).digest('hex');
}

function setCachedAnalysis(key, value) {
  if (analysisCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = analysisCache.keys().next().value;
    analysisCache.delete(oldestKey);
  }
  analysisCache.set(key, value);
}

/**
 * Fast deterministic check for obvious non-resume documents (bills, invoices, tickets, templates)
 * so they can be rejected in <5ms without waiting on an external API call.
 */
function detectObviousNonResume(text) {
  const resumeSectionHits = [
    /\b(experience|work history|employment)\b/i,
    /\b(education|university|bachelor|master|degree|b\.tech|b\.sc)\b/i,
    /\b(skills|technologies|technical skills)\b/i,
    /\b(projects|certifications|summary|objective)\b/i,
    /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/i
  ].filter((rx) => rx.test(text)).length;

  const lowerText = text.toLowerCase();
  const nonResumeIndicators = [
    { type: 'Utility / Electricity Bill', terms: ['kwh', 'billing period', 'amount due', 'meter reading', 'substation', 'account number', 'due date', 'electricity usage'] },
    { type: 'Invoice / Receipt', terms: ['invoice number', 'subtotal', 'tax total', 'bill to', 'payment receipt', 'grand total'] },
    { type: 'Ticket / Booking Confirmation', terms: ['seat number', 'showtime', 'boarding pass', 'pnr', 'booking id', 'ticket no', 'cinema', 'screen'] },
    { type: 'Project Submission Template', terms: ['submission template', 'read this before you start', 'fill in section', 'create a new operator', 'taking any screenshot'] }
  ];

  for (const category of nonResumeIndicators) {
    const hits = category.terms.filter((term) => lowerText.includes(term));
    if (hits.length >= 2 && resumeSectionHits < 2) {
      return {
        isResume: false,
        documentType: category.type,
        nonResumeReason: `Detected non-resume content (${hits.slice(0, 3).join(', ')}). This file looks like a ${category.type} rather than a resume or CV. Please upload a valid resume containing your experience, education, and skills.`
      };
    }
  }

  return null;
}

/**
 * Clamps a numeric score to an integer between 0 and 100.
 */
function clampScore(value, fallback = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

/**
 * Normalizes and validates the structured JSON returned by Gemini.
 */
function normalizeAiResponse(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('AI returned an invalid response structure.');
  }

  const isResume = raw.isResume === true;

  if (!isResume) {
    const documentType =
      typeof raw.documentType === 'string' && raw.documentType.trim()
        ? raw.documentType.trim()
        : 'Non-Resume Document';
    const nonResumeReason =
      typeof raw.nonResumeReason === 'string' && raw.nonResumeReason.trim()
        ? raw.nonResumeReason.trim()
        : `This document appears to be a "${documentType}" rather than a resume or CV. Please upload a valid resume containing your contact details, skills, education, and work experience.`;

    return {
      isResume: false,
      documentType,
      nonResumeReason,
      atsScore: 0,
      grammarScore: 0,
      keywordScore: 0,
      overallScore: 0,
      feedback: '',
      summary: '',
      weakAreas: [],
      strongSkills: [],
      suggestions: [],
      recommendedCourses: [],
      skills: [],
      jobRecommendations: []
    };
  }

  const skills = Array.isArray(raw.skills)
    ? raw.skills
        .filter((s) => s && typeof s.name === 'string' && s.name.trim())
        .map((s) => ({
          name: s.name.trim(),
          status: s.status === 'matched' ? 'matched' : 'missing'
        }))
    : [];

  const jobRecommendations = Array.isArray(raw.jobRecommendations)
    ? raw.jobRecommendations
        .filter((j) => j && typeof j.jobRole === 'string' && j.jobRole.trim())
        .slice(0, 5)
        .map((j) => ({
          jobRole: j.jobRole.trim(),
          matchPercentage: clampScore(j.matchPercentage, 50),
          salaryRange: typeof j.salaryRange === 'string' ? j.salaryRange.trim() : ''
        }))
    : [];

  const toStringArray = (val) =>
    Array.isArray(val)
      ? val.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim())
      : [];

  const atsScore = clampScore(raw.atsScore);
  const grammarScore = clampScore(raw.grammarScore);
  const keywordScore = clampScore(raw.keywordScore);
  const overallScore =
    raw.overallScore !== undefined
      ? clampScore(raw.overallScore)
      : Math.round((atsScore + grammarScore + keywordScore) / 3);

  return {
    isResume: true,
    documentType: 'Resume / CV',
    nonResumeReason: '',
    atsScore,
    grammarScore,
    keywordScore,
    overallScore,
    feedback: typeof raw.feedback === 'string' ? raw.feedback.trim() : '',
    summary: typeof raw.summary === 'string' ? raw.summary.trim() : '',
    weakAreas: toStringArray(raw.weakAreas),
    strongSkills: toStringArray(raw.strongSkills),
    suggestions: toStringArray(raw.suggestions),
    recommendedCourses: toStringArray(raw.recommendedCourses),
    skills,
    jobRecommendations
  };
}

/**
 * Calls Gemini generateContent API with model fallback on 404.
 */
async function callGemini(prompt, apiKey) {
  const modelsToTry = [DEFAULT_MODEL, ...FALLBACK_MODELS.filter((m) => m !== DEFAULT_MODEL)];
  let lastError = null;

  for (const model of modelsToTry) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const generationConfig = {
      responseMimeType: 'application/json',
      temperature: 0.2
    };
    // Disable reasoning tokens on flash models that support thinkingConfig to minimize latency
    if (model === 'gemini-3.5-flash') {
      generationConfig.thinkingConfig = { thinkingBudget: 0 };
    }

    try {
      const response = await geminiClient.post(url, {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig
      });

      const candidateText = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!candidateText) {
        throw new Error('Empty response received from Gemini AI.');
      }

      let cleanJsonString = candidateText.trim();
      if (cleanJsonString.startsWith('```')) {
        cleanJsonString = cleanJsonString
          .replace(/^```json/i, '')
          .replace(/^```/, '')
          .replace(/```$/, '')
          .trim();
      }

      return JSON.parse(cleanJsonString);
    } catch (error) {
      const status = error.response?.status;
      lastError = error;
      const isRetryable =
        status === 404 ||
        status === 429 ||
        (status >= 500 && status < 600) ||
        error.code === 'ECONNABORTED';
      if (isRetryable) {
        console.warn(`Gemini model "${model}" failed (${status || error.code || error.message}); trying next fallback model...`);
        continue;
      }
      break;
    }
  }

  const apiMessage = lastError?.response?.data?.error?.message || lastError?.message || 'Unknown Gemini API error';
  const err = new Error(`AI analysis failed: ${apiMessage}`);
  err.statusCode = 502;
  throw err;
}

/**
 * Analyzes uploaded document text (and optional job description) using Gemini API.
 * First verifies whether the document is actually a resume/CV; rejects bills, tickets,
 * templates, invoices, or unrelated documents before producing ATS scores and advice.
 * @param {string} resumeText - Extracted document text.
 * @param {string} [jobDescription] - Optional job description to compare against.
 * @returns {Promise<object>} - Structured validation and analysis results.
 */
async function analyzeResume(resumeText, jobDescription = '') {
  const apiKey = process.env.GEMINI_API_KEY;
  const trimmedText = (resumeText || '').slice(0, MAX_RESUME_CHARS);
  const trimmedJd = (jobDescription || '').trim().slice(0, MAX_JD_CHARS);

  // Instant <5ms cache hit for repeated requests
  const cacheKey = getCacheKey(trimmedText, trimmedJd);
  if (analysisCache.has(cacheKey)) {
    return analysisCache.get(cacheKey);
  }

  // Instant <5ms rejection for obvious bills, invoices, tickets, and templates
  const obviousNonResume = detectObviousNonResume(trimmedText);
  if (obviousNonResume) {
    const normalized = normalizeAiResponse(obviousNonResume);
    setCachedAnalysis(cacheKey, normalized);
    return normalized;
  }

  if (!apiKey) {
    console.warn('GEMINI_API_KEY is not defined. Using offline heuristic analysis.');
    return getOfflineHeuristicAnalysis(trimmedText, trimmedJd);
  }

  const prompt = `You are an expert ATS evaluator and career coach.
Step 1: Check if "Document" is genuinely a Resume/CV (personal profile with skills, experience, education, or projects). If it is a bill, invoice, ticket, assignment/submission template, form, article, or unrelated doc, set "isResume": false, "documentType", and a helpful 1-2 sentence "nonResumeReason", with 0 scores and [] arrays.
Step 2: If "isResume": true, score honestly (0-100 ints) and give concise, concrete feedback grounded strictly in the text${trimmedJd ? ' compared against the Job Description' : ''}.

JSON schema:
{"isResume":true,"documentType":"Resume / CV","nonResumeReason":"","atsScore":0,"grammarScore":0,"keywordScore":0,"overallScore":0,"feedback":"...","summary":"...","weakAreas":["..."],"strongSkills":["..."],"suggestions":["..."],"recommendedCourses":["..."],"skills":[{"name":"...","status":"matched"}],"jobRecommendations":[{"jobRole":"...","matchPercentage":80,"salaryRange":"$80k-$110k"}]}

Document:
"""
${trimmedText}
"""${trimmedJd ? `\nJob Description:\n"""\n${trimmedJd}\n"""` : ''}`;

  const parsed = await callGemini(prompt, apiKey);
  const normalized = normalizeAiResponse(parsed);
  setCachedAnalysis(cacheKey, normalized);
  return normalized;
}

/**
 * Offline heuristic fallback used ONLY when GEMINI_API_KEY is not configured.
 */
function getOfflineHeuristicAnalysis(resumeText, jobDescription) {
  const lowerText = resumeText.toLowerCase();

  const nonResumeIndicators = [
    { type: 'Utility / Electricity Bill', terms: ['kwh', 'billing period', 'amount due', 'meter reading', 'substation', 'account number', 'due date', 'electricity usage'] },
    { type: 'Invoice / Receipt', terms: ['invoice number', 'subtotal', 'tax total', 'bill to', 'payment receipt', 'grand total'] },
    { type: 'Ticket / Booking Confirmation', terms: ['seat number', 'showtime', 'boarding pass', 'pnr', 'booking id', 'ticket no', 'cinema', 'screen'] },
    { type: 'Project Submission Template', terms: ['submission template', 'read this before you start', 'fill in section', 'create a new operator', 'taking any screenshot'] }
  ];

  for (const category of nonResumeIndicators) {
    const hits = category.terms.filter((term) => lowerText.includes(term));
    if (hits.length >= 2) {
      return normalizeAiResponse({
        isResume: false,
        documentType: category.type,
        nonResumeReason: `Detected non-resume content (${hits.slice(0, 3).join(', ')}). This file looks like a ${category.type} rather than a resume or CV.`
      });
    }
  }

  const resumeSectionHits = [
    /\b(experience|work history|employment)\b/i,
    /\b(education|university|bachelor|master|degree|b\.tech|b\.sc)\b/i,
    /\b(skills|technologies|technical skills)\b/i,
    /\b(projects|certifications|summary|objective)\b/i,
    /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/i
  ].filter((rx) => rx.test(resumeText)).length;

  if (resumeSectionHits < 2) {
    return normalizeAiResponse({
      isResume: false,
      documentType: 'Unrecognized Document',
      nonResumeReason: 'Could not find standard resume sections (such as Experience, Education, Skills, or Contact Info). Please upload a valid resume or CV.'
    });
  }

  const potentialSkills = [
    { name: 'JavaScript', regex: /\b(javascript|js|es6)\b/i },
    { name: 'React.js', regex: /\b(react|reactjs|react\.js)\b/i },
    { name: 'Node.js', regex: /\b(node|nodejs|node\.js|express)\b/i },
    { name: 'Python', regex: /\bpython\b/i },
    { name: 'SQL / MySQL', regex: /\b(mysql|sql|postgresql|database)\b/i },
    { name: 'Docker', regex: /\b(docker|kubernetes|containers)\b/i },
    { name: 'Git', regex: /\b(git|github|gitlab|version control)\b/i },
    { name: 'HTML/CSS', regex: /\b(html|css|sass|tailwind)\b/i },
    { name: 'TypeScript', regex: /\btypescript\b/i },
    { name: 'AWS', regex: /\b(aws|amazon web services|cloud)\b/i }
  ];

  const skills = potentialSkills.map((s) => ({
    name: s.name,
    status: s.regex.test(resumeText) ? 'matched' : 'missing'
  }));

  const matchedList = skills.filter((s) => s.status === 'matched').map((s) => s.name);
  const missingList = skills.filter((s) => s.status === 'missing').map((s) => s.name);
  const matchPct = Math.round((matchedList.length / skills.length) * 100);

  const atsScore = clampScore(matchPct + 25);
  const grammarScore = 80;
  const keywordScore = clampScore(matchPct + 15);
  const overallScore = Math.round((atsScore + grammarScore + keywordScore) / 3);

  return normalizeAiResponse({
    isResume: true,
    atsScore,
    grammarScore,
    keywordScore,
    overallScore,
    feedback: `Offline analysis completed (GEMINI_API_KEY not configured). Matched skills detected: ${matchedList.join(', ') || 'none'}.${jobDescription ? ' Add a Gemini API key for full job-description matching.' : ''}`,
    summary: `Candidate profile mentions ${matchedList.length > 0 ? matchedList.join(', ') : 'general skills'}.`,
    weakAreas: [
      missingList.length > 0
        ? `Consider adding relevant experience or keywords for: ${missingList.slice(0, 3).join(', ')}.`
        : 'Add more quantified business impact metrics to your bullet points.',
      'Quantify achievements with concrete metrics (e.g., latency reduced, users served, % improvement).'
    ],
    strongSkills: matchedList.length > 0 ? matchedList : ['Communication', 'Problem Solving'],
    suggestions: [
      'Quantify achievements in your work experience and projects using numbers and percentages.',
      'Include clear section headings: Summary, Skills, Experience, Projects, Education.',
      'Tailor your skills and bullet points directly to the target job description.'
    ],
    recommendedCourses: [
      `Deepen practical skills in ${missingList[0] || 'System Design'} via hands-on projects.`,
      'Practice structured technical storytelling and ATS keyword optimization.'
    ],
    skills,
    jobRecommendations: [
      { jobRole: 'Software Engineer', matchPercentage: Math.max(overallScore, 50), salaryRange: '$85,000 - $115,000' },
      { jobRole: 'Full Stack Developer', matchPercentage: Math.max(overallScore - 5, 45), salaryRange: '$80,000 - $110,000' },
      { jobRole: 'Frontend Developer', matchPercentage: Math.max(overallScore - 8, 45), salaryRange: '$75,000 - $105,000' }
    ]
  });
}

module.exports = { analyzeResume };

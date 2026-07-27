const express = require('express');
const router = express.Router();
const resumeController = require('../controllers/resumeController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

router.post('/upload', protect, upload.single('resume'), resumeController.uploadAndAnalyze);
router.get('/history', protect, resumeController.getResumeHistory);
router.get('/analysis/:analysisId', protect, resumeController.getAnalysisDetails);
router.delete('/:id', protect, resumeController.deleteResume);

module.exports = router;

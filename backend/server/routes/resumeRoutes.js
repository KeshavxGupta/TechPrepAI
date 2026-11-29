const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getTemplates,
  saveTemplate,
  deleteTemplate,
  getUserResumes,
  getResumeById,
  saveResume,
  scanAts,
  deleteResume
} = require('../controllers/resumeController');

router.get('/templates', getTemplates);
router.post('/templates', protect, authorize('admin'), saveTemplate);
router.delete('/templates/:id', protect, authorize('admin'), deleteTemplate);

router.post('/', saveResume);
router.post('/scan-ats', scanAts);
router.get('/user/:email', getUserResumes);
router.get('/:id', getResumeById);
router.delete('/:id', deleteResume);

module.exports = router;

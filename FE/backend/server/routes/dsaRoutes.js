const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getProblems,
  getProblemById,
  createProblem,
  deleteProblem,
  runCode,
  submitSolution,
  getUserSubmissions,
  getDraft,
  saveDraft
} = require('../controllers/dsaController');

router.get('/problems', getProblems);
router.post('/problems', protect, authorize('admin'), createProblem);
router.get('/problems/:problemId', getProblemById);
router.delete('/problems/:problemId', protect, authorize('admin'), deleteProblem);
router.post('/run', runCode);
router.post('/submit', submitSolution);
router.get('/submissions/user/:email', getUserSubmissions);
router.get('/draft', getDraft);
router.put('/draft', saveDraft);

module.exports = router;

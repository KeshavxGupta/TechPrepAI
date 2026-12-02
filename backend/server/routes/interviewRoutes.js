const express = require('express');
const router = express.Router();
const {
  getInterviews,
  createInterview,
  updateInterview,
  deleteInterview,
  createAttempt,
  getAllAttempts,
  getUserAttempts,
  updateAttemptFeedback
} = require('../controllers/interviewController');

// Attempt routes first so :id does not capture "attempts"
router.get('/attempts', getAllAttempts);
router.post('/attempts', createAttempt);
router.get('/attempts/user/:email', getUserAttempts);
router.patch('/attempts/:id', updateAttemptFeedback);

// Interview template routes
router.get('/', getInterviews);
router.post('/', createInterview);
router.put('/:id', updateInterview);
router.delete('/:id', deleteInterview);

module.exports = router;

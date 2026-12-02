const mongoose = require('mongoose');
const Interview = require('../models/Interview');
const InterviewAttempt = require('../models/InterviewAttempt');

function sanitizeQuestions(questions) {
  if (!Array.isArray(questions)) return [];
  return questions
    .filter((q) => q && typeof q.questionText === 'string' && q.questionText.trim().length > 0)
    .map((q) => ({
      questionText: q.questionText.trim(),
      sampleAnswer: typeof q.sampleAnswer === 'string' ? q.sampleAnswer.trim() : '',
      topic: typeof q.topic === 'string' ? q.topic.trim() : ''
    }));
}

// @desc    Get all interviews (supports ?activeOnly=true)
// @route   GET /api/interviews
exports.getInterviews = async (req, res) => {
  try {
    const filter = req.query.activeOnly === 'true' ? { isActive: true } : {};
    const interviews = await Interview.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, count: interviews.length, interviews });
  } catch (error) {
    console.error('[Interview] getInterviews error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to fetch interviews', error: error.message });
  }
};

// @desc    Create a new interview
// @route   POST /api/interviews
exports.createInterview = async (req, res) => {
  try {
    const { title, category, difficulty, durationMinutes, description, questions, isActive } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ success: false, message: 'Interview title is required' });
    }

    const cleanQuestions = sanitizeQuestions(questions);
    const interview = await Interview.create({
      title: String(title).trim(),
      category: category ? String(category).trim() : 'Frontend',
      difficulty: difficulty ? String(difficulty).trim() : 'Medium',
      durationMinutes: Number(durationMinutes) > 0 ? Number(durationMinutes) : 15,
      description: description ? String(description).trim() : '',
      questions: cleanQuestions,
      isActive: isActive !== undefined ? Boolean(isActive) : true
    });

    return res.status(201).json({ success: true, message: 'Interview created successfully', interview });
  } catch (error) {
    console.error('[Interview] createInterview error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to create interview', error: error.message });
  }
};

// @desc    Update an existing interview
// @route   PUT /api/interviews/:id
exports.updateInterview = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid interview ID' });
    }

    const existing = await Interview.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Interview not found' });
    }

    const { title, category, difficulty, durationMinutes, description, questions, isActive } = req.body;
    if (title !== undefined) existing.title = String(title).trim() || existing.title;
    if (category !== undefined) existing.category = String(category).trim();
    if (difficulty !== undefined) existing.difficulty = String(difficulty).trim();
    if (durationMinutes !== undefined) {
      existing.durationMinutes = Number(durationMinutes) > 0 ? Number(durationMinutes) : existing.durationMinutes;
    }
    if (description !== undefined) existing.description = String(description).trim();
    if (questions !== undefined) existing.questions = sanitizeQuestions(questions);
    if (isActive !== undefined) existing.isActive = Boolean(isActive);

    const updated = await existing.save();
    return res.status(200).json({ success: true, message: 'Interview updated successfully', interview: updated });
  } catch (error) {
    console.error('[Interview] updateInterview error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update interview', error: error.message });
  }
};

// @desc    Delete an interview
// @route   DELETE /api/interviews/:id
exports.deleteInterview = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid interview ID' });
    }

    const deleted = await Interview.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Interview not found' });
    }

    return res.status(200).json({ success: true, message: 'Interview deleted successfully' });
  } catch (error) {
    console.error('[Interview] deleteInterview error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete interview', error: error.message });
  }
};

// @desc    Save a user's completed interview attempt
// @route   POST /api/interviews/attempts
exports.createAttempt = async (req, res) => {
  try {
    const {
      interviewId,
      interviewTitle,
      category,
      studentName,
      studentEmail,
      email,
      answers,
      answeredCount,
      totalQuestions,
      timeTakenSeconds,
      status
    } = req.body;

    const normalizedAnswers = Array.isArray(answers)
      ? answers.map((a) => ({
          questionText: String(a?.questionText || ''),
          userAnswer: String(a?.userAnswer || '')
        }))
      : [];

    const computedAnswered =
      answeredCount !== undefined
        ? Number(answeredCount)
        : normalizedAnswers.filter((a) => a.userAnswer.trim().length > 0).length;

    const resolvedEmail = String(studentEmail || email || 'guest@techprepai.com').trim().toLowerCase();

    const attempt = await InterviewAttempt.create({
      interviewId: interviewId ? String(interviewId) : '',
      interviewTitle: interviewTitle ? String(interviewTitle).trim() : 'Mock Interview',
      category: category ? String(category).trim() : 'General',
      studentName: studentName ? String(studentName).trim() : 'Student',
      studentEmail: resolvedEmail,
      answers: normalizedAnswers,
      answeredCount: computedAnswered,
      totalQuestions: totalQuestions !== undefined ? Number(totalQuestions) : normalizedAnswers.length,
      timeTakenSeconds: timeTakenSeconds !== undefined ? Math.max(0, Number(timeTakenSeconds)) : 0,
      status: status ? String(status) : 'Completed',
      adminFeedback: '',
      adminScore: null
    });

    return res.status(201).json({ success: true, message: 'Interview attempt saved', attempt });
  } catch (error) {
    console.error('[Interview] createAttempt error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to save interview attempt', error: error.message });
  }
};

// @desc    Admin fetches all user interview attempts
// @route   GET /api/interviews/attempts
exports.getAllAttempts = async (req, res) => {
  try {
    const attempts = await InterviewAttempt.find().sort({ createdAt: -1 });
    return res.status(200).json({ success: true, count: attempts.length, attempts });
  } catch (error) {
    console.error('[Interview] getAllAttempts error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to fetch interview attempts', error: error.message });
  }
};

// @desc    User fetches their own past interview attempts (case-insensitive)
// @route   GET /api/interviews/attempts/user/:email
exports.getUserAttempts = async (req, res) => {
  try {
    const rawEmail = String(req.params.email || '').trim();
    if (!rawEmail) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }
    const escaped = rawEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const emailRegex = new RegExp(`^${escaped}$`, 'i');

    const attempts = await InterviewAttempt.find({
      $or: [{ studentEmail: emailRegex }, { email: emailRegex }]
    }).sort({ createdAt: -1 });

    return res.status(200).json({ success: true, count: attempts.length, attempts });
  } catch (error) {
    console.error('[Interview] getUserAttempts error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to fetch user interview attempts', error: error.message });
  }
};

// @desc    Admin updates adminScore and adminFeedback for an attempt
// @route   PATCH /api/interviews/attempts/:id
exports.updateAttemptFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid attempt ID' });
    }

    const attempt = await InterviewAttempt.findById(id);
    if (!attempt) {
      return res.status(404).json({ success: false, message: 'Interview attempt not found' });
    }

    const { adminScore, adminFeedback, status } = req.body;

    if (adminScore !== undefined) {
      if (adminScore === null || adminScore === '') {
        attempt.adminScore = null;
      } else {
        const parsedScore = Number(adminScore);
        if (Number.isNaN(parsedScore)) {
          return res.status(400).json({ success: false, message: 'adminScore must be a valid number' });
        }
        attempt.adminScore = parsedScore;
      }
    }

    if (adminFeedback !== undefined) {
      attempt.adminFeedback = String(adminFeedback);
    }

    if (status !== undefined) {
      attempt.status = String(status);
    } else if (
      (attempt.adminScore !== null && attempt.adminScore !== undefined) ||
      (attempt.adminFeedback && attempt.adminFeedback.trim().length > 0)
    ) {
      attempt.status = 'Reviewed';
    }

    const updated = await attempt.save();
    return res.status(200).json({ success: true, message: 'Feedback saved successfully', attempt: updated });
  } catch (error) {
    console.error('[Interview] updateAttemptFeedback error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update attempt feedback', error: error.message });
  }
};

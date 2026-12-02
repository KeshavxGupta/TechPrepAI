const mongoose = require('mongoose');

const attemptAnswerSchema = new mongoose.Schema(
  {
    questionText: { type: String, default: '' },
    userAnswer: { type: String, default: '' }
  },
  { _id: false }
);

const interviewAttemptSchema = new mongoose.Schema(
  {
    interviewId: {
      type: String,
      index: true
    },
    interviewTitle: {
      type: String,
      default: ''
    },
    category: {
      type: String,
      default: ''
    },
    studentName: {
      type: String,
      default: 'Student'
    },
    studentEmail: {
      type: String,
      lowercase: true,
      trim: true,
      index: true
    },
    answers: {
      type: [attemptAnswerSchema],
      default: []
    },
    answeredCount: {
      type: Number,
      default: 0
    },
    totalQuestions: {
      type: Number,
      default: 0
    },
    timeTakenSeconds: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      default: 'Completed'
    },
    adminFeedback: {
      type: String,
      default: ''
    },
    adminScore: {
      type: Number,
      default: null
    }
  },
  {
    strict: false,
    timestamps: true
  }
);

module.exports = mongoose.model('InterviewAttempt', interviewAttemptSchema);

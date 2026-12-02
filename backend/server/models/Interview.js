const mongoose = require('mongoose');

const interviewQuestionSchema = new mongoose.Schema(
  {
    questionText: { type: String, required: true, trim: true },
    sampleAnswer: { type: String, default: '', trim: true },
    topic: { type: String, default: '', trim: true }
  },
  { _id: false }
);

const interviewSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Interview title is required'],
      trim: true
    },
    category: {
      type: String,
      default: 'Frontend',
      trim: true
    },
    difficulty: {
      type: String,
      default: 'Medium',
      trim: true
    },
    durationMinutes: {
      type: Number,
      default: 15,
      min: 1
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    questions: {
      type: [interviewQuestionSchema],
      default: []
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    strict: false,
    timestamps: true
  }
);

module.exports = mongoose.model('Interview', interviewSchema);

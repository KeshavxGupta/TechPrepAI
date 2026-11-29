const mongoose = require('mongoose');

const dsaDraftSchema = new mongoose.Schema(
  {
    studentEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    problemId: {
      type: String,
      required: true,
      trim: true,
    },
    language: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    code: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

dsaDraftSchema.index({ studentEmail: 1, problemId: 1, language: 1 }, { unique: true });

module.exports = mongoose.model('DsaDraft', dsaDraftSchema);


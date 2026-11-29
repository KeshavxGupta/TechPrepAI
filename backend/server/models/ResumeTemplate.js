const mongoose = require('mongoose');

const resumeTemplateSchema = new mongoose.Schema(
  {
    templateId: {
      type: String,
      unique: true,
      required: true,
      trim: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      default: 'Software Engineering'
    },
    description: {
      type: String,
      default: ''
    },
    layoutType: {
      type: String,
      default: 'silicon_valley'
    },
    defaultColor: {
      type: String,
      default: '#2563eb'
    },
    fontFamily: {
      type: String,
      default: 'Inter, sans-serif'
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('ResumeTemplate', resumeTemplateSchema);

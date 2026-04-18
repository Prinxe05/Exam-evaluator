const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  questionText: { type: String, required: true },
  type: {
    type: String,
    enum: ['short_text', 'long_essay', 'mcq', 'code'],
    required: true
  },
  // For MCQ
  options: [{ type: String }],
  correctOption: { type: Number }, // index of correct option
  // For text/essay/code — used as reference for AI evaluation
  modelAnswer: { type: String },
  maxScore: { type: Number, default: 10 },
  language: { type: String, default: 'javascript' }, // for code questions
});

const examSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  subject: { type: String },
  duration: { type: Number, default: 60 }, // minutes
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  questions: [questionSchema],
  isPublished: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Exam', examSchema);

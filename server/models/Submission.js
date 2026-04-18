const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
  questionText: String,
  type: String,
  studentAnswer: { type: String, required: true },
  // AI evaluation results
  score: { type: Number, default: 0 },
  maxScore: { type: Number, default: 10 },
  grade: { type: String }, // A, B, C, D, F
  feedback: { type: String },
  strengths: [String],
  improvements: [String],
  isCorrect: Boolean, // for MCQ
});

const submissionSchema = new mongoose.Schema({
  exam: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  answers: [answerSchema],
  totalScore: { type: Number, default: 0 },
  maxTotalScore: { type: Number, default: 0 },
  percentage: { type: Number, default: 0 },
  overallGrade: { type: String },
  overallFeedback: { type: String },
  status: { type: String, enum: ['pending', 'evaluated', 'failed'], default: 'pending' },
  timeTaken: { type: Number }, // minutes
}, { timestamps: true });

module.exports = mongoose.model('Submission', submissionSchema);

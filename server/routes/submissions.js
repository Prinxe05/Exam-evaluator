const express = require('express');
const Exam = require('../models/Exam');
const Submission = require('../models/Submission');
const { protect, teacherOnly } = require('../middleware/auth');
const { evaluateSubmission } = require('../services/evaluator');

const router = express.Router();

// POST /api/submissions — submit exam answers
router.post('/', protect, async (req, res) => {
  try {
    const { examId, answers, timeTaken } = req.body;

    const exam = await Exam.findById(examId);
    if (!exam) return res.status(404).json({ message: 'Exam not found' });

    // Prevent duplicate submissions
    const existing = await Submission.findOne({ exam: examId, student: req.user._id });
    if (existing) return res.status(409).json({ message: 'You have already submitted this exam' });

    // Evaluate with AI
    const evaluation = await evaluateSubmission(exam, answers);

    const submission = await Submission.create({
      exam: examId,
      student: req.user._id,
      timeTaken,
      ...evaluation,
    });

    await submission.populate('exam', 'title subject');
    res.status(201).json(submission);
  } catch (err) {
    console.error('Submission error:', err);
    res.status(500).json({ message: err.message });
  }
});

// GET /api/submissions/my — student's own submission history
router.get('/my', protect, async (req, res) => {
  try {
    const submissions = await Submission.find({ student: req.user._id })
      .populate('exam', 'title subject description')
      .sort('-createdAt');
    res.json(submissions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/submissions/:id — get a specific submission
router.get('/:id', protect, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id)
      .populate('exam', 'title subject description')
      .populate('student', 'name email');

    if (!submission) return res.status(404).json({ message: 'Submission not found' });

    // Students can only see their own
    if (req.user.role === 'student' &&
        submission.student._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(submission);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/submissions/exam/:examId — teacher views all submissions for their exam
router.get('/exam/:examId', protect, teacherOnly, async (req, res) => {
  try {
    const exam = await Exam.findOne({ _id: req.params.examId, teacher: req.user._id });
    if (!exam) return res.status(403).json({ message: 'Access denied' });

    const submissions = await Submission.find({ exam: req.params.examId })
      .populate('student', 'name email')
      .sort('-createdAt');
    res.json(submissions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

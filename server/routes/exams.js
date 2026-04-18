const express = require('express');
const Exam = require('../models/Exam');
const { protect, teacherOnly } = require('../middleware/auth');

const router = express.Router();

// GET /api/exams — list published exams (students) or own exams (teachers)
router.get('/', protect, async (req, res) => {
  try {
    const filter = req.user.role === 'teacher'
      ? { teacher: req.user._id }
      : { isPublished: true };
    const exams = await Exam.find(filter)
      .populate('teacher', 'name email')
      .select('-questions.modelAnswer')
      .sort('-createdAt');
    res.json(exams);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/exams/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id).populate('teacher', 'name');
    if (!exam) return res.status(404).json({ message: 'Exam not found' });

    // Hide model answers from students
    if (req.user.role === 'student') {
      const safeExam = exam.toObject();
      safeExam.questions = safeExam.questions.map(q => {
        const { modelAnswer, correctOption, ...rest } = q;
        return rest;
      });
      return res.json(safeExam);
    }
    res.json(exam);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/exams — create exam (teacher only)
router.post('/', protect, teacherOnly, async (req, res) => {
  try {
    const exam = await Exam.create({ ...req.body, teacher: req.user._id });
    res.status(201).json(exam);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/exams/:id — update exam (teacher only, own exam)
router.put('/:id', protect, teacherOnly, async (req, res) => {
  try {
    const exam = await Exam.findOne({ _id: req.params.id, teacher: req.user._id });
    if (!exam) return res.status(404).json({ message: 'Exam not found or access denied' });

    Object.assign(exam, req.body);
    await exam.save();
    res.json(exam);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/exams/:id
router.delete('/:id', protect, teacherOnly, async (req, res) => {
  try {
    const exam = await Exam.findOneAndDelete({ _id: req.params.id, teacher: req.user._id });
    if (!exam) return res.status(404).json({ message: 'Exam not found' });
    res.json({ message: 'Exam deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

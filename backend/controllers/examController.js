
const Exam = require("../models/Exam");

// Get logged-in user's exams
exports.getExams = async (req, res) => {
  try {
    const exams = await Exam.find({
      userId: req.user.userId,
    }).sort({ examDate: 1 });

    res.status(200).json(exams);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch exams",
      error: error.message,
    });
  }
};

// Add exam
exports.addExam = async (req, res) => {
  try {
    const { examName, subject, examDate, description } = req.body;

    const exam = await Exam.create({
      userId: req.user.userId,
      examName,
      subject,
      examDate,
      description,
    });

    res.status(201).json({
      message: "Exam added successfully",
      exam,
    });
  } catch (error) {
    res.status(400).json({
      message: "Failed to add exam",
      error: error.message,
    });
  }
};

// Update exam
exports.updateExam = async (req, res) => {
  try {
    const { examName, subject, examDate, description } = req.body;

    const exam = await Exam.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.userId,
      },
      {
        $set: {
          examName,
          subject,
          examDate,
          description,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!exam) {
      return res.status(404).json({
        message: "Exam not found",
      });
    }

    res.status(200).json({
      message: "Exam updated successfully",
      exam,
    });
  } catch (error) {
    res.status(400).json({
      message: "Failed to update exam",
      error: error.message,
    });
  }
};

// Delete exam
exports.deleteExam = async (req, res) => {
  try {
    const exam = await Exam.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!exam) {
      return res.status(404).json({
        message: "Exam not found",
      });
    }

    res.status(200).json({
      message: "Exam deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete exam",
      error: error.message,
    });
  }
};

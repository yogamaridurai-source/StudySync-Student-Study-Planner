const mongoose = require("mongoose");
const Quiz = require("../models/Quiz");
const QuizAttempt = require("../models/QuizAttempt");

// GET - List only quizzes created by the logged-in user
exports.getQuizzes = async (req, res) => {
  try {
    const quizzes = await Quiz.find({ userId: req.user.userId }).sort({
      createdAt: -1,
    });
    res.status(200).json(quizzes);
  } catch (error) {
    console.error("Get quizzes error:", error);
    res.status(500).json({ message: "Unable to fetch quizzes" });
  }
};

// GET - One quiz belonging to the logged-in user
exports.getQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!quiz) return res.status(404).json({ message: "Quiz not found" });
    res.status(200).json(quiz);
  } catch (error) {
    console.error("Get quiz error:", error);
    res.status(500).json({ message: "Unable to fetch quiz" });
  }
};

// POST - Create quiz for logged-in user
exports.createQuiz = async (req, res) => {
  try {
    const { title, subject, description = "", questions } = req.body;

    if (
      !title?.trim() ||
      !subject?.trim() ||
      !Array.isArray(questions) ||
      questions.length === 0
    ) {
      return res.status(400).json({
        message: "Quiz title, subject and at least one question are required",
      });
    }

    const quiz = await Quiz.create({
      userId: req.user.userId,
      title: title.trim(),
      subject: subject.trim(),
      description,
      questions,
    });

    res.status(201).json(quiz);
  } catch (error) {
    console.error("Create quiz error:", error);
    res.status(400).json({ message: error.message || "Unable to create quiz" });
  }
};

// PUT - Update only a quiz owned by the logged-in user
exports.updateQuiz = async (req, res) => {
  try {
    const updates = {};
    const { title, subject, description, questions } = req.body;

    if (title !== undefined) updates.title = title;
    if (subject !== undefined) updates.subject = subject;
    if (description !== undefined) updates.description = description;
    if (questions !== undefined) updates.questions = questions;

    const quiz = await Quiz.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!quiz) return res.status(404).json({ message: "Quiz not found" });
    res.status(200).json(quiz);
  } catch (error) {
    console.error("Update quiz error:", error);
    res.status(400).json({ message: error.message || "Unable to update quiz" });
  }
};

// DELETE - Delete owned quiz and its attempts
exports.deleteQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    await QuizAttempt.deleteMany({
      quizId: quiz._id,
      userId: req.user.userId,
    });

    res.status(200).json({ message: "Quiz deleted successfully" });
  } catch (error) {
    console.error("Delete quiz error:", error);
    res.status(500).json({ message: "Unable to delete quiz" });
  }
};

// POST - Submit answers and save this user's attempt
exports.submitQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    const { answers } = req.body;

    if (
      !Array.isArray(answers) ||
      answers.length !== quiz.questions.length
    ) {
      return res.status(400).json({
        message: "Please submit an answer for every question",
      });
    }

    let correctAnswers = 0;

    quiz.questions.forEach((question, index) => {
      if (answers[index] === question.correctAnswer) {
        correctAnswers += 1;
      }
    });

    const totalQuestions = quiz.questions.length;
    const score = Math.round((correctAnswers / totalQuestions) * 100);

    const attempt = await QuizAttempt.create({
      userId: req.user.userId,
      quizId: quiz._id,
      quizTitle: quiz.title,
      subject: quiz.subject,
      totalQuestions,
      correctAnswers,
      score,
      answers,
    });

    res.status(201).json({
      message: "Quiz submitted successfully",
      attempt,
    });
  } catch (error) {
    console.error("Submit quiz error:", error);
    res.status(500).json({ message: "Unable to submit quiz" });
  }
};

// GET - Attempt history for this user's quiz only
exports.getQuizAttempts = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid quiz ID" });
    }

    const quiz = await Quiz.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    const attempts = await QuizAttempt.find({
      quizId: quiz._id,
      userId: req.user.userId,
    }).sort({ createdAt: -1 });

    res.status(200).json(attempts);
  } catch (error) {
    console.error("Get quiz attempts error:", error);
    res.status(500).json({ message: "Unable to load quiz history" });
  }
};

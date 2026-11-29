const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const quizController = require("../controllers/quizController");

router.use(authMiddleware);

router.get("/", quizController.getQuizzes);
router.post("/", quizController.createQuiz);
router.get("/:id", quizController.getQuiz);
router.put("/:id", quizController.updateQuiz);
router.delete("/:id", quizController.deleteQuiz);
router.post("/:id/submit", quizController.submitQuiz);
router.get("/:id/attempts", quizController.getQuizAttempts);

module.exports = router;

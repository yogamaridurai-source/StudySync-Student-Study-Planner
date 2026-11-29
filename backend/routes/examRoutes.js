
const express = require("express");
const router = express.Router();

const {
  getExams,
  addExam,
  updateExam,
  deleteExam,
} = require("../controllers/examController");

const authMiddleware = require("../middleware/authMiddleware");

router.get("/", authMiddleware, getExams);
router.post("/", authMiddleware, addExam);
router.put("/:id", authMiddleware, updateExam);
router.delete("/:id", authMiddleware, deleteExam);

module.exports = router;

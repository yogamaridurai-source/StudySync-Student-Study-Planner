
const express = require("express");
const router = express.Router();

const {
  getStreaks,
  logStudyActivity,
  updateStreak,
  deleteStreak,
} = require("../controllers/streakController");

const authMiddleware = require("../middleware/authMiddleware");

router.get("/", authMiddleware, getStreaks);
router.post("/log", authMiddleware, logStudyActivity);
router.put("/:id", authMiddleware, updateStreak);
router.delete("/:id", authMiddleware, deleteStreak);

module.exports = router;

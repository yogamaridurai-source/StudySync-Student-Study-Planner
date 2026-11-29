
const express = require("express");
const router = express.Router();

const {
  getSchedules,
  addSchedule,
  updateSchedule,
  deleteSchedule,
} = require("../controllers/scheduleController");

const authMiddleware = require("../middleware/authMiddleware");

router.get("/", authMiddleware, getSchedules);
router.post("/", authMiddleware, addSchedule);
router.put("/:id", authMiddleware, updateSchedule);
router.delete("/:id", authMiddleware, deleteSchedule);

module.exports = router;

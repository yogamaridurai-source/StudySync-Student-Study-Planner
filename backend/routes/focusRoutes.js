
const express = require("express");
const router = express.Router();

const {
  getFocusSessions,
  addFocusSession,
  deleteFocusSession,
} = require("../controllers/focusController");

const authMiddleware = require("../middleware/authMiddleware");

router.get("/", authMiddleware, getFocusSessions);
router.post("/", authMiddleware, addFocusSession);
router.delete("/:id", authMiddleware, deleteFocusSession);

module.exports = router;

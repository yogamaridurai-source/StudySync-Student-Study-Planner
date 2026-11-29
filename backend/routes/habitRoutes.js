const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const habitController = require("../controllers/habitController");

router.use(authMiddleware);

router.get("/", habitController.getHabits);
router.post("/", habitController.createHabit);
router.put("/:id", habitController.updateHabit);
router.patch("/:id/toggle", habitController.toggleHabit);
router.delete("/:id", habitController.deleteHabit);

module.exports = router;

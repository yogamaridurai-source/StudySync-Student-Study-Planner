
const FocusSession = require("../models/FocusSession");

// Get logged-in user's focus sessions
exports.getFocusSessions = async (req, res) => {
  try {
    const sessions = await FocusSession.find({
      userId: req.user.userId,
    }).sort({ completedAt: -1 });

    res.status(200).json(sessions);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch focus sessions",
      error: error.message,
    });
  }
};

// Add completed focus session
exports.addFocusSession = async (req, res) => {
  try {
    const { subject, duration, completed } = req.body;

    const session = await FocusSession.create({
      userId: req.user.userId,
      subject,
      duration,
      completed: completed === true,
      completedAt: completed === true ? new Date() : null,
    });

    res.status(201).json({
      message: "Focus session saved successfully",
      session,
    });
  } catch (error) {
    res.status(400).json({
      message: "Failed to save focus session",
      error: error.message,
    });
  }
};

// Delete focus session
exports.deleteFocusSession = async (req, res) => {
  try {
    const session = await FocusSession.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!session) {
      return res.status(404).json({
        message: "Focus session not found",
      });
    }

    res.status(200).json({
      message: "Focus session deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete focus session",
      error: error.message,
    });
  }
};

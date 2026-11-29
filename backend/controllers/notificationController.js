
const Notification = require("../models/Notification");

// GET - Get only logged-in user's notifications
exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      userId: req.user.userId,
    }).sort({ createdAt: -1 });

    res.status(200).json(notifications);
  } catch (error) {
    console.error("Get notifications error:", error);
    res.status(500).json({ message: "Unable to fetch notifications" });
  }
};

// POST - Create notification for logged-in user
exports.createNotification = async (req, res) => {
  try {
    const { type, sourceId, title, message, priority } = req.body;

    if (!type || !title || !message) {
      return res.status(400).json({
        message: "Type, title and message are required",
      });
    }

    const allowedTypes = ["task", "exam", "reminder"];

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        message: "Invalid notification type",
      });
    }

    // Check duplicate only inside the current user's account
    if (sourceId) {
      const existing = await Notification.findOne({
        userId: req.user.userId,
        type,
        sourceId: String(sourceId),
      });

      if (existing) {
        return res.status(200).json(existing);
      }
    }

    const notification = await Notification.create({
      userId: req.user.userId,
      type,
      sourceId: sourceId ? String(sourceId) : "",
      title,
      message,
      priority: ["Low", "Medium", "High"].includes(priority)
        ? priority
        : "Medium",
    });

    res.status(201).json(notification);
  } catch (error) {
    console.error("Create notification error:", error);

    // Handles duplicate-key race condition
    if (error.code === 11000) {
      const existing = await Notification.findOne({
        userId: req.user.userId,
        type: req.body.type,
        sourceId: String(req.body.sourceId || ""),
      });

      if (existing) return res.status(200).json(existing);
    }

    res.status(500).json({ message: "Unable to create notification" });
  }
};

// PUT - Update only this user's notification
exports.updateNotification = async (req, res) => {
  try {
    const updates = {};

    if (typeof req.body.read === "boolean") {
      updates.read = req.body.read;
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.userId,
      },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!notification) {
      return res.status(404).json({
        message: "Notification not found",
      });
    }

    res.status(200).json(notification);
  } catch (error) {
    console.error("Update notification error:", error);
    res.status(500).json({ message: "Unable to update notification" });
  }
};

// DELETE - Delete only this user's notification
exports.deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!notification) {
      return res.status(404).json({
        message: "Notification not found",
      });
    }

    res.status(200).json({
      message: "Notification deleted successfully",
    });
  } catch (error) {
    console.error("Delete notification error:", error);
    res.status(500).json({ message: "Unable to delete notification" });
  }
};

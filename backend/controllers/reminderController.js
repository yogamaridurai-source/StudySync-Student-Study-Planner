const Reminder = require("../models/Reminder");

// GET - Get logged-in user's reminders
exports.getReminders = async (req, res) => {
  try {
    const reminders = await Reminder.find({
      userId: req.user.userId,
    }).sort({ reminderDate: 1, reminderTime: 1 });

    res.status(200).json(reminders);
  } catch (error) {
    res.status(500).json({
      message: "Error fetching reminders",
      error: error.message,
    });
  }
};

// POST - Create reminder
exports.createReminder = async (req, res) => {
  try {
    const { title, subject, reminderDate, reminderTime } = req.body;

    const reminder = await Reminder.create({
      userId: req.user.userId,
      title,
      subject,
      reminderDate,
      reminderTime,
      notified: false,
    });

    res.status(201).json({
      message: "Reminder created successfully",
      reminder,
    });
  } catch (error) {
    res.status(400).json({
      message: "Error creating reminder",
      error: error.message,
    });
  }
};

// PUT - Update own reminder
exports.updateReminder = async (req, res) => {
  try {
    const allowedFields = [
      "title",
      "subject",
      "reminderDate",
      "reminderTime",
      "notified",
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const reminder = await Reminder.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.userId,
      },
      {
        $set: updates,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!reminder) {
      return res.status(404).json({
        message: "Reminder not found",
      });
    }

    res.status(200).json({
      message: "Reminder updated successfully",
      reminder,
    });
  } catch (error) {
    res.status(400).json({
      message: "Error updating reminder",
      error: error.message,
    });
  }
};

// DELETE - Delete own reminder
exports.deleteReminder = async (req, res) => {
  try {
    const reminder = await Reminder.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!reminder) {
      return res.status(404).json({
        message: "Reminder not found",
      });
    }

    res.status(200).json({
      message: "Reminder deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      message: "Error deleting reminder",
      error: error.message,
    });
  }
};
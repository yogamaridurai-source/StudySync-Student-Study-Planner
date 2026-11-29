
const Goal = require("../models/Goal");

// GET - Current user's goals
exports.getGoals = async (req, res) => {
  try {
    const goals = await Goal.find({
      userId: req.user.userId,
    }).sort({ date: -1, createdAt: -1 });

    res.status(200).json(goals);
  } catch (error) {
    console.error("Get goals error:", error);
    res.status(500).json({ message: "Unable to fetch goals" });
  }
};

// POST - Create goal for current user
exports.createGoal = async (req, res) => {
  try {
    const {
      title,
      subject,
      targetMinutes,
      completedMinutes = 0,
      date,
    } = req.body;

    const target = Number(targetMinutes);
    const completed = Number(completedMinutes);

    if (
      !title?.trim() ||
      !subject?.trim() ||
      !date ||
      !Number.isInteger(target) ||
      target < 1 ||
      !Number.isInteger(completed) ||
      completed < 0 ||
      completed > target
    ) {
      return res.status(400).json({
        message: "Please provide valid goal details",
      });
    }

    const goal = await Goal.create({
      userId: req.user.userId,
      title: title.trim(),
      subject: subject.trim(),
      targetMinutes: target,
      completedMinutes: completed,
      date,
    });

    res.status(201).json(goal);
  } catch (error) {
    console.error("Create goal error:", error);
    res.status(500).json({ message: "Unable to create goal" });
  }
};

// PUT - Update only current user's goal
exports.updateGoal = async (req, res) => {
  try {
    const updates = {};
    const { title, subject, targetMinutes, completedMinutes, date } = req.body;

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({ message: "Invalid goal title" });
      }
      updates.title = title.trim();
    }

    if (subject !== undefined) {
      if (typeof subject !== "string" || !subject.trim()) {
        return res.status(400).json({ message: "Invalid subject" });
      }
      updates.subject = subject.trim();
    }

    if (date !== undefined) {
      if (typeof date !== "string" || !date) {
        return res.status(400).json({ message: "Invalid date" });
      }
      updates.date = date;
    }

    if (targetMinutes !== undefined) {
      const target = Number(targetMinutes);
      if (!Number.isInteger(target) || target < 1) {
        return res.status(400).json({ message: "Invalid target minutes" });
      }
      updates.targetMinutes = target;
    }

    if (completedMinutes !== undefined) {
      const completed = Number(completedMinutes);
      if (!Number.isInteger(completed) || completed < 0) {
        return res.status(400).json({ message: "Invalid completed minutes" });
      }
      updates.completedMinutes = completed;
    }

    const currentGoal = await Goal.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!currentGoal) {
      return res.status(404).json({ message: "Goal not found" });
    }

    const finalTarget =
      updates.targetMinutes ?? currentGoal.targetMinutes;
    const finalCompleted =
      updates.completedMinutes ?? currentGoal.completedMinutes;

    if (finalCompleted > finalTarget) {
      return res.status(400).json({
        message: "Completed minutes cannot exceed target minutes",
      });
    }

    const updatedGoal = await Goal.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.userId,
      },
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.status(200).json(updatedGoal);
  } catch (error) {
    console.error("Update goal error:", error);
    res.status(500).json({ message: "Unable to update goal" });
  }
};

// DELETE - Delete only current user's goal
exports.deleteGoal = async (req, res) => {
  try {
    const goal = await Goal.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }

    res.status(200).json({ message: "Goal deleted successfully" });
  } catch (error) {
    console.error("Delete goal error:", error);
    res.status(500).json({ message: "Unable to delete goal" });
  }
};

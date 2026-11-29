const Habit = require("../models/Habit");

const getHabits = async (req, res) => {
  try {
    const habits = await Habit.find({ userId: req.user.userId }).sort({ createdAt: -1 });
    res.json(habits);
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch habits" });
  }
};

const createHabit = async (req, res) => {
  try {
    const { title, description = "", targetDays = 7 } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Habit name is required" });
    }
    const days = Number(targetDays);
    if (!Number.isInteger(days) || days < 1 || days > 7) {
      return res.status(400).json({ message: "Weekly target must be between 1 and 7" });
    }

    const habit = await Habit.create({
      userId: req.user.userId,
      title: title.trim(),
      description: String(description).trim(),
      targetDays: days,
    });
    res.status(201).json(habit);
  } catch (error) {
    res.status(500).json({ message: "Unable to create habit" });
  }
};

const updateHabit = async (req, res) => {
  try {
    const updates = {};
    if (req.body.title !== undefined) {
      if (!String(req.body.title).trim()) {
        return res.status(400).json({ message: "Habit name is required" });
      }
      updates.title = String(req.body.title).trim();
    }
    if (req.body.description !== undefined) {
      updates.description = String(req.body.description).trim();
    }
    if (req.body.targetDays !== undefined) {
      const days = Number(req.body.targetDays);
      if (!Number.isInteger(days) || days < 1 || days > 7) {
        return res.status(400).json({ message: "Weekly target must be between 1 and 7" });
      }
      updates.targetDays = days;
    }

    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!habit) return res.status(404).json({ message: "Habit not found" });
    res.json(habit);
  } catch (error) {
    res.status(500).json({ message: "Unable to update habit" });
  }
};

const toggleHabit = async (req, res) => {
  try {
    const { date } = req.body;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: "A valid date is required" });
    }

    const habit = await Habit.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });
    if (!habit) return res.status(404).json({ message: "Habit not found" });

    const index = habit.completedDates.indexOf(date);
    if (index >= 0) habit.completedDates.splice(index, 1);
    else habit.completedDates.push(date);

    await habit.save();
    res.json(habit);
  } catch (error) {
    res.status(500).json({ message: "Unable to update habit completion" });
  }
};

const deleteHabit = async (req, res) => {
  try {
    const habit = await Habit.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });
    if (!habit) return res.status(404).json({ message: "Habit not found" });
    res.json({ message: "Habit deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Unable to delete habit" });
  }
};

module.exports = { getHabits, createHabit, updateHabit, toggleHabit, deleteHabit };

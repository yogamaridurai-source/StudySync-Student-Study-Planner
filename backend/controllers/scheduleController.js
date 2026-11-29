
const Schedule = require("../models/Schedule");

// GET SCHEDULES
const getSchedules = async (req, res) => {
  try {
    const schedules = await Schedule.find({
      userId: req.user.userId,
    }).sort({ day: 1, startTime: 1 });

    res.status(200).json(schedules);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ADD SCHEDULE
const addSchedule = async (req, res) => {
  try {
    const { title, subject, day, startTime, endTime } = req.body;

    const schedule = await Schedule.create({
      userId: req.user.userId,
      title,
      subject,
      day,
      startTime,
      endTime,
    });

    res.status(201).json(schedule);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// UPDATE SCHEDULE
const updateSchedule = async (req, res) => {
  try {
    const { title, subject, day, startTime, endTime } = req.body;

    const updates = {};

    if (title !== undefined) updates.title = title;
    if (subject !== undefined) updates.subject = subject;
    if (day !== undefined) updates.day = day;
    if (startTime !== undefined) updates.startTime = startTime;
    if (endTime !== undefined) updates.endTime = endTime;

    const schedule = await Schedule.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.userId,
      },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!schedule) {
      return res.status(404).json({
        message: "Schedule not found or access denied",
      });
    }

    res.status(200).json(schedule);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// DELETE SCHEDULE
const deleteSchedule = async (req, res) => {
  try {
    const schedule = await Schedule.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!schedule) {
      return res.status(404).json({
        message: "Schedule not found or access denied",
      });
    }

    res.status(200).json({
      message: "Schedule deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getSchedules,
  addSchedule,
  updateSchedule,
  deleteSchedule,
};

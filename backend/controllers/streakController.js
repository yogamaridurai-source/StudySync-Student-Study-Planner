
const Streak = require("../models/Streak");

const getTodayDate = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
};

const calculatePoints = (studyMinutes, completedGoals) => {
  return Math.floor(studyMinutes / 5) + completedGoals * 10;
};

const getDateDifference = (date1, date2) => {
  const first = new Date(`${date1}T00:00:00Z`);
  const second = new Date(`${date2}T00:00:00Z`);

  return Math.round((second - first) / (1000 * 60 * 60 * 24));
};

// GET - User's streak summary
exports.getStreaks = async (req, res) => {
  try {
    const userId = req.user.userId;

    const streaks = await Streak.find({ userId })
      .sort({ date: -1 });

    const totalStudyMinutes = streaks.reduce(
      (total, item) => total + item.studyMinutes,
      0
    );

    const totalCompletedGoals = streaks.reduce(
      (total, item) => total + item.completedGoals,
      0
    );

    const totalPoints = streaks.reduce(
      (total, item) => total + item.points,
      0
    );

    const dates = streaks.map((item) => item.date);
    const today = getTodayDate();
    const yesterday = new Date(
      `${today}T00:00:00Z`
    );

    yesterday.setUTCDate(yesterday.getUTCDate() - 1);

    const yesterdayString = yesterday.toISOString().slice(0, 10);

    let currentStreak = 0;

    if (dates.includes(today) || dates.includes(yesterdayString)) {
      let checkDate = dates.includes(today) ? today : yesterdayString;

      while (dates.includes(checkDate)) {
        currentStreak++;

        const previousDate = new Date(
          `${checkDate}T00:00:00Z`
        );

        previousDate.setUTCDate(previousDate.getUTCDate() - 1);
        checkDate = previousDate.toISOString().slice(0, 10);
      }
    }

    const ascendingDates = [...dates].sort();
    let bestStreak = 0;
    let runningStreak = 0;
    let previousDate = null;

    for (const date of ascendingDates) {
      if (!previousDate) {
        runningStreak = 1;
      } else {
        const difference = getDateDifference(previousDate, date);

        if (difference === 1) {
          runningStreak++;
        } else if (difference > 1) {
          runningStreak = 1;
        }
      }

      bestStreak = Math.max(bestStreak, runningStreak);
      previousDate = date;
    }

    res.status(200).json({
      streaks,
      currentStreak,
      bestStreak,
      totalStudyMinutes,
      totalCompletedGoals,
      totalPoints,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching study streaks",
      error: error.message,
    });
  }
};

// POST - Record today's study activity
exports.logStudyActivity = async (req, res) => {
  try {
    const studyMinutes = Number(req.body.studyMinutes || 0);
    const completedGoals = Number(req.body.completedGoals || 0);

    if (
      !Number.isInteger(studyMinutes) ||
      !Number.isInteger(completedGoals) ||
      studyMinutes < 0 ||
      completedGoals < 0 ||
      (studyMinutes === 0 && completedGoals === 0)
    ) {
      return res.status(400).json({
        message: "Enter valid study minutes or completed goals",
      });
    }

    const today = getTodayDate();
    const userId = req.user.userId;

    const streak = await Streak.findOneAndUpdate(
      { userId, date: today },
      {
        $inc: {
          studyMinutes,
          completedGoals,
        },
        $setOnInsert: {
          userId,
          date: today,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    streak.points = calculatePoints(
      streak.studyMinutes,
      streak.completedGoals
    );

    await streak.save();

    res.status(201).json({
      message: "Study activity recorded successfully",
      streak,
    });
  } catch (error) {
    res.status(400).json({
      message: "Error recording study activity",
      error: error.message,
    });
  }
};

// PUT - Update own study activity
exports.updateStreak = async (req, res) => {
  try {
    const studyMinutes = Number(req.body.studyMinutes);
    const completedGoals = Number(req.body.completedGoals);

    if (
      !Number.isInteger(studyMinutes) ||
      !Number.isInteger(completedGoals) ||
      studyMinutes < 0 ||
      completedGoals < 0 ||
      (studyMinutes === 0 && completedGoals === 0)
    ) {
      return res.status(400).json({
        message: "Enter valid study minutes or completed goals",
      });
    }

    const points = calculatePoints(
      studyMinutes,
      completedGoals
    );

    const streak = await Streak.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.userId,
      },
      {
        $set: {
          studyMinutes,
          completedGoals,
          points,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!streak) {
      return res.status(404).json({
        message: "Study activity not found",
      });
    }

    res.status(200).json({
      message: "Study activity updated successfully",
      streak,
    });
  } catch (error) {
    res.status(400).json({
      message: "Error updating study activity",
      error: error.message,
    });
  }
};

// DELETE - Delete own study activity
exports.deleteStreak = async (req, res) => {
  try {
    const streak = await Streak.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!streak) {
      return res.status(404).json({
        message: "Study activity not found",
      });
    }

    res.status(200).json({
      message: "Study activity deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      message: "Error deleting study activity",
      error: error.message,
    });
  }
};

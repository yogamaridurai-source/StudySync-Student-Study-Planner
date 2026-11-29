
const User = require("../models/User");
const UserProfile = require("../models/UserProfile");

const getProfile = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [user, profile] = await Promise.all([
      User.findById(userId).select("email"),
      UserProfile.findOne({ userId }),
    ]);

    if (!user) {
      return res.status(404).json({
        message: "User account not found",
      });
    }

    res.json({
      fullName: profile?.fullName || "",
      email: user.email || "",
      course: profile?.course || "",
      college: profile?.college || "",
      dailyStudyGoal: profile?.dailyStudyGoal ?? 3,
      theme: profile?.theme || "light",
      notificationsEnabled:
        profile?.notificationsEnabled ?? true,
    });
  } catch (error) {
    console.error("Get profile error:", error);

    res.status(500).json({
      message: "Unable to load profile",
    });
  }
};

const updateProfile = async (req, res) => {
  try {
    const userId = req.user.userId;

    const {
      fullName,
      course,
      college,
      dailyStudyGoal,
      theme,
      notificationsEnabled,
    } = req.body;

    // Validate daily study goal
    if (
      dailyStudyGoal !== undefined &&
      (
        !Number.isFinite(Number(dailyStudyGoal)) ||
        Number(dailyStudyGoal) < 1 ||
        Number(dailyStudyGoal) > 24
      )
    ) {
      return res.status(400).json({
        message: "Daily study goal must be between 1 and 24 hours",
      });
    }

    // Validate theme
    if (
      theme !== undefined &&
      !["light", "dark", "system"].includes(theme)
    ) {
      return res.status(400).json({
        message: "Invalid theme selected",
      });
    }

    const update = {};

    if (typeof fullName === "string") {
      update.fullName = fullName.trim();
    }

    if (typeof course === "string") {
      update.course = course.trim();
    }

    if (typeof college === "string") {
      update.college = college.trim();
    }

    if (dailyStudyGoal !== undefined) {
      update.dailyStudyGoal = Number(dailyStudyGoal);
    }

    if (theme !== undefined) {
      update.theme = theme;
    }

    if (typeof notificationsEnabled === "boolean") {
      update.notificationsEnabled = notificationsEnabled;
    }

    const profile = await UserProfile.findOneAndUpdate(
      { userId },
      {
        $set: update,
        $setOnInsert: { userId },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    const user = await User.findById(userId).select("email");

    if (!user) {
      return res.status(404).json({
        message: "User account not found",
      });
    }

    res.json({
      fullName: profile.fullName || "",
      email: user.email || "",
      course: profile.course || "",
      college: profile.college || "",
      dailyStudyGoal: profile.dailyStudyGoal ?? 3,
      theme: profile.theme || "light",
      notificationsEnabled:
        profile.notificationsEnabled ?? true,
    });
  } catch (error) {
    console.error("Update profile error:", error);

    res.status(500).json({
      message: "Unable to save settings",
    });
  }
};

module.exports = {
  getProfile,
  updateProfile,
};


const mongoose = require("mongoose");

const streakSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    date: {
      type: String,
      required: true,
    },

    studyMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },

    completedGoals: {
      type: Number,
      default: 0,
      min: 0,
    },

    points: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

streakSchema.index(
  { userId: 1, date: 1 },
  { unique: true }
);

module.exports = mongoose.model("Streak", streakSchema);

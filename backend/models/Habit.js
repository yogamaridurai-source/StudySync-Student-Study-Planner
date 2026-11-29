const mongoose = require("mongoose");

const habitSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    targetDays: { type: Number, min: 1, max: 7, default: 7 },
    completedDates: { type: [String], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Habit", habitSchema);

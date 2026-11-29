
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: ["task", "exam", "reminder"],
      required: true,
    },

    sourceId: {
      type: String,
      default: "",
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },

    read: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Avoid duplicate source notifications for the same user
notificationSchema.index(
  { userId: 1, type: 1, sourceId: 1 },
  { unique: true, partialFilterExpression: { sourceId: { $gt: "" } } }
);

module.exports = mongoose.model("Notification", notificationSchema);

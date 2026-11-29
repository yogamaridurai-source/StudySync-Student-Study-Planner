
const express = require("express");
const cors = require("cors");
const path = require("path");

// Load .env before importing controllers and routes
require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

// Check whether JWT_SECRET is loaded
console.log(
  "JWT_SECRET loaded:",
  Boolean(process.env.JWT_SECRET)
);

const connectDB = require("./config/db");

const app = express();

// Database connection
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Home route
app.get("/", (req, res) => {
  res.send("StudySync API is running!");
});

// API Routes
app.use("/api/tasks", require("./routes/taskRoutes"));
app.use("/api/schedules", require("./routes/scheduleRoutes"));
app.use("/api/exams", require("./routes/examRoutes"));
app.use("/api/focus", require("./routes/focusRoutes"));
app.use("/api/notes", require("./routes/noteRoutes"));
app.use("/api/reminders", require("./routes/reminderRoutes"));
app.use("/api/streaks", require("./routes/streakRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/goals", require("./routes/goalRoutes"));
app.use("/api/quizzes", require("./routes/quizRoutes"));
app.use("/api/flashcards", require("./routes/flashcardRoutes"));
app.use("/api/habits", require("./routes/habitRoutes"));
app.use("/api/materials", require("./routes/materialRoutes"));
app.use("/api/profile", require("./routes/profileRoutes"));
app.use("/api/auth", require("./routes/authRoutes"));

// Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

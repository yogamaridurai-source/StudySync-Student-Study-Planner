
import { useEffect, useState } from "react";

import Header from "../components/Header";
import StatCard from "../components/StatCard";
import TaskList from "../components/TaskList";

import {
  getTasks,
  addTask,
  updateTask,
  deleteTask,
} from "../services/taskService";

const FOCUS_API =
  "https://studysync-backend-mtgo.onrender.com/api/focus";

const STREAK_API =
  "https://studysync-backend-mtgo.onrender.com/api/streaks";

// JWT Authentication
const getAuthHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("studysyncToken")}`,
});

// Handle array or object API responses
const getArray = (data, key) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  return [];
};

// Get logged-in user's display name
const getLoggedInUserName = () => {
  let user = {};

  try {
    const storedUser = localStorage.getItem("studysyncUser");
    user = storedUser ? JSON.parse(storedUser) : {};
  } catch (error) {
    user = {};
  }

  const savedName =
    user.fullName ||
    user.name ||
    user.username ||
    user.displayName ||
    localStorage.getItem("studysyncUsername") ||
    localStorage.getItem("userName");

  let name = savedName;

  if (!name) {
    const email =
      user.email ||
      localStorage.getItem("studysyncEmail") ||
      "";

    name = email.includes("@")
      ? email.split("@")[0]
      : "Student";
  }

  return String(name)
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase()) || "Student";
};

// Safely get session date
const getSessionDate = (session) => {
  const dateValue =
    session.completedAt ||
    session.createdAt ||
    session.sessionDate ||
    session.date;

  if (!dateValue) return null;

  const date = new Date(dateValue);

  return Number.isNaN(date.getTime()) ? null : date;
};

function Dashboard({ isAuthenticated = false, onLoginRequest }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [dueDate, setDueDate] = useState("");

  const [extraStats, setExtraStats] = useState({
    todayStudyMinutes: 0,
    currentStreak: 0,
    totalPoints: 0,
  });

  const userName = isAuthenticated
    ? getLoggedInUserName()
    : "Student";

  // Login required alert
  const requireLogin = () => {
    alert("Please login to access this feature.");
    onLoginRequest?.();
  };

  // LOAD DASHBOARD DATA
  const loadDashboardData = async () => {
    if (!isAuthenticated) return;

    try {
      setError("");

      const headers = getAuthHeaders();

      const results = await Promise.allSettled([
        getTasks(),

        fetch(FOCUS_API, {
          headers,
        }).then(async (response) => {
          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || "Focus data failed");
          }

          return data;
        }),

        fetch(STREAK_API, {
          headers,
        }).then(async (response) => {
          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || "Streak data failed");
          }

          return data;
        }),
      ]);

      // TASK DATA
      if (results[0].status === "fulfilled") {
        const taskData = results[0].value;

        setTasks(
          Array.isArray(taskData)
            ? taskData
            : taskData.tasks || []
        );
      } else {
        console.error("Task loading error:", results[0].reason);
        setError("Task data loading failed. Check your backend.");
      }

      // FOCUS SESSION DATA
      let todayStudyMinutes = 0;

      if (results[1].status === "fulfilled") {
        const focusData = results[1].value;
        const sessions = getArray(focusData, "sessions");

        const today = new Date().toDateString();

        todayStudyMinutes = sessions
          .filter((session) => {
            const sessionDate = getSessionDate(session);

            if (!sessionDate) return false;

            return (
              sessionDate.toDateString() === today &&
              session.completed !== false
            );
          })
          .reduce(
            (total, session) =>
              total + (Number(session.duration) || 0),
            0
          );
      } else {
        console.error("Focus loading error:", results[1].reason);
      }

      // STREAK DATA
      let currentStreak = 0;
      let totalPoints = 0;

      if (results[2].status === "fulfilled") {
        const streakData = results[2].value;
        const summary = streakData.summary || streakData;

        currentStreak = Number(summary.currentStreak) || 0;
        totalPoints = Number(summary.totalPoints) || 0;
      } else {
        console.error("Streak loading error:", results[2].reason);
      }

      setExtraStats({
        todayStudyMinutes,
        currentStreak,
        totalPoints,
      });
    } catch (err) {
      console.error("Dashboard error:", err);
      setError("Dashboard data loading failed.");
    } finally {
      setLoading(false);
    }
  };

  // LOAD DATA BASED ON LOGIN STATUS
  useEffect(() => {
    if (!isAuthenticated) {
      setTasks([]);

      setExtraStats({
        todayStudyMinutes: 0,
        currentStreak: 0,
        totalPoints: 0,
      });

      setLoading(false);
      setError("");
      return;
    }

    setLoading(true);
    loadDashboardData();
  }, [isAuthenticated]);

  // ADD TASK
  const handleAddTask = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) {
      requireLogin();
      return;
    }

    if (!title.trim() || !subject.trim()) return;

    try {
      const newTask = await addTask({
        title,
        subject,
        priority,
        dueDate,
      });

      setTasks((prev) => [
        newTask.task || newTask,
        ...prev,
      ]);

      setTitle("");
      setSubject("");
      setPriority("Medium");
      setDueDate("");

      setError("");
    } catch (err) {
      console.error(err);
      setError("Task adding failed.");
    }
  };

  // TOGGLE TASK
  const handleToggle = async (task) => {
    if (!isAuthenticated) {
      requireLogin();
      return;
    }

    try {
      const updated = await updateTask(task._id, {
        completed: !task.completed,
      });

      setTasks((prev) =>
        prev.map((item) =>
          item._id === task._id
            ? updated.task || updated
            : item
        )
      );
    } catch (err) {
      console.error(err);
      setError("Task update failed.");
    }
  };

  // DELETE TASK
  const handleDelete = async (id) => {
    if (!isAuthenticated) {
      requireLogin();
      return;
    }

    try {
      await deleteTask(id);

      setTasks((prev) =>
        prev.filter((task) => task._id !== id)
      );
    } catch (err) {
      console.error(err);
      setError("Task deletion failed.");
    }
  };

  // TASK STATISTICS
  const total = tasks.length;

  const completed = tasks.filter(
    (task) => task.completed
  ).length;

  const pending = total - completed;

  const progress =
    total === 0
      ? 0
      : Math.round((completed / total) * 100);

  return (
    <main className="main-content">

      <Header
        isAuthenticated={isAuthenticated}
        onLoginRequest={onLoginRequest}
      />

      {/* ERROR MESSAGE */}
      {error && (
        <div className="error-message">
          {error}

          <button
            type="button"
            onClick={() => setError("")}
          >
            ✕
          </button>
        </div>
      )}

      {/* UPDATED WELCOME BANNER ONLY */}
      <section
        className="welcome-section"
        style={{
          position: "relative",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "24px",
          flexWrap: "wrap",
          padding: "38px 42px",
          minHeight: "220px",
          borderRadius: "22px",
          background:
            "linear-gradient(120deg, #172554 0%, #3730a3 52%, #6d28d9 100%)",
          color: "#ffffff",
          boxShadow: "0 12px 30px rgba(55, 48, 163, 0.20)",
        }}
      >
        <div style={{ position: "relative", zIndex: 2 }}>

          <p
            style={{
              display: "inline-block",
              padding: "7px 13px",
              margin: "0 0 16px",
              borderRadius: "30px",
              background: "rgba(255,255,255,0.15)",
              color: "#e0e7ff",
              fontSize: "12px",
              fontWeight: "700",
              letterSpacing: "1.5px",
            }}
          >
            ✨ YOUR LEARNING JOURNEY
          </p>

          <h1
            style={{
              margin: "0 0 12px",
              color: "#ffffff",
              fontSize: "clamp(25px, 4vw, 36px)",
              fontWeight: "800",
              lineHeight: "1.25",
            }}
          >
            {isAuthenticated
              ? `Welcome back, ${userName}! 👋`
              : "Welcome to StudySync! 👋"}
          </h1>

          <p
            style={{
              margin: "0",
              maxWidth: "520px",
              color: "#e0e7ff",
              fontSize: "15px",
              lineHeight: "1.8",
            }}
          >
            Stay focused, plan your day, and achieve your goals.
            Make every study session count!
          </p>

          {!isAuthenticated && (
            <p
              className="guest-message"
              style={{
                marginTop: "12px",
                color: "#c7d2fe",
                fontSize: "13px",
                lineHeight: "1.7",
              }}
            >
              Explore StudySync and organize your learning journey.
              Login to manage your personal study activities.
            </p>
          )}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "9px",
              marginTop: "22px",
              color: "#ffffff",
              fontSize: "13px",
              fontWeight: "600",
            }}
          >
            <span>🎯</span>
            <span>Learn Better. Stay Consistent. Achieve More.</span>
          </div>

        </div>

        <div
          style={{
            position: "relative",
            zIndex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "145px",
            height: "145px",
            minWidth: "110px",
            borderRadius: "50%",
            background: "rgba(255,255,255,0.13)",
            border: "1px solid rgba(255,255,255,0.22)",
            fontSize: "70px",
            boxShadow: "0 8px 25px rgba(0,0,0,0.12)",
          }}
        >
          📚

          <span
            style={{
              position: "absolute",
              top: "8px",
              right: "5px",
              fontSize: "25px",
            }}
          >
            ✨
          </span>

          <span
            style={{
              position: "absolute",
              bottom: "8px",
              left: "5px",
              fontSize: "22px",
            }}
          >
            ⭐
          </span>
        </div>

        {/* Decorative background circles */}
        <div
          style={{
            position: "absolute",
            width: "220px",
            height: "220px",
            borderRadius: "50%",
            background: "rgba(255,255,255,0.045)",
            top: "-110px",
            right: "100px",
            pointerEvents: "none",
          }}
        />

        <div
          style={{
            position: "absolute",
            width: "160px",
            height: "160px",
            borderRadius: "50%",
            background: "rgba(255,255,255,0.05)",
            bottom: "-100px",
            right: "260px",
            pointerEvents: "none",
          }}
        />

      </section>

      {/* MAIN TASK STATISTICS */}
      <section className="stats-grid">

        <StatCard
          title="Total Tasks"
          value={total}
          subtitle="All study tasks"
          icon="📋"
          color="blue"
        />

        <StatCard
          title="Completed"
          value={completed}
          subtitle="Tasks finished"
          icon="✓"
          color="green"
        />

        <StatCard
          title="Pending"
          value={pending}
          subtitle="Tasks remaining"
          icon="⏳"
          color="orange"
        />

        <StatCard
          title="Progress"
          value={`${progress}%`}
          subtitle="Overall completion"
          icon="📈"
          color="purple"
        />

      </section>

      {/* ADDITIONAL STUDY STATISTICS */}
      <section className="dashboard-extra-stats">

        <div className="dashboard-extra-card">
          <span>⏱️</span>

          <div>
            <p>Today's Study Time</p>
            <h2>{extraStats.todayStudyMinutes} min</h2>
          </div>
        </div>

        <div className="dashboard-extra-card">
          <span>🔥</span>

          <div>
            <p>Current Streak</p>
            <h2>{extraStats.currentStreak} Days</h2>
          </div>
        </div>

        <div className="dashboard-extra-card">
          <span>⭐</span>

          <div>
            <p>Total Points</p>
            <h2>{extraStats.totalPoints}</h2>
          </div>
        </div>

      </section>

      {/* TASKS AND ADD TASK FORM */}
      <section className="dashboard-grid">

        {/* MY STUDY TASKS */}
        <div className="panel task-panel" id="tasks">

          <div className="panel-header">
            <div>
              <h2>My Study Tasks</h2>
              <p>Manage your daily learning activities</p>
            </div>

            <span className="task-count">
              {pending} pending
            </span>
          </div>

          {!isAuthenticated ? (
            <div className="guest-empty-state">
              <p>🔒</p>
              <h3>Your study tasks will appear here.</h3>
              <p>Login to create and manage your personal tasks.</p>
              <button
                type="button"
                className="guest-login-button"
                onClick={onLoginRequest}
              >
                Login to Continue
              </button>
            </div>
          ) : loading ? (
            <p className="loading">
              Loading tasks...
            </p>
          ) : (
            <TaskList
              tasks={tasks}
              onToggle={handleToggle}
              onDelete={handleDelete}
            />
          )}

        </div>

        {/* ADD NEW TASK */}
        <div className="panel add-panel">

          <div className="panel-header">
            <div>
              <h2>Add New Task</h2>
              <p>Plan your next study session</p>
            </div>
          </div>

          <form
            onSubmit={handleAddTask}
            className="task-form"
          >

            <label>Task Name</label>

            <input
              type="text"
              placeholder="e.g. Study Data Structures"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <label>Subject</label>

            <input
              type="text"
              placeholder="e.g. Computer Science"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />

            <label>Priority</label>

            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>

            <label>Due Date</label>

            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />

            <button
              className="add-button"
              type="submit"
            >
              + Add Study Task
            </button>

          </form>

        </div>

      </section>

      {/* STUDY PROGRESS */}
      <section className="panel progress-panel">

        <div className="panel-header">
          <div>
            <h2>Your Study Progress</h2>
            <p>Keep going, every small step matters!</p>
          </div>

          <strong className="progress-number">
            {progress}%
          </strong>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${progress}%`,
            }}
          />
        </div>

        <p className="progress-caption">
          {completed} of {total} tasks completed
        </p>

      </section>

    </main>
  );
}

export default Dashboard;

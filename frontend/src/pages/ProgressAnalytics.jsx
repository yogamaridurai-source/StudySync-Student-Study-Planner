
import { useEffect, useState } from "react";

const TASK_API = "https://studysync-backend-mtgo.onrender.com/api/tasks";
const SCHEDULE_API = "https://studysync-backend-mtgo.onrender.com/api/schedules";
const FOCUS_API = "https://studysync-backend-mtgo.onrender.com/api/focus";

// JWT Authentication
const getAuthHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("studysyncToken")}`,
});

// Normalize API response
const getArray = (data, key) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data[key])) return data[key];
  return [];
};

// Safe date parser
const getSessionDate = (session) => {
  const dateValue = session.completedAt || session.createdAt;

  if (!dateValue) return null;

  const date = new Date(dateValue);

  return Number.isNaN(date.getTime()) ? null : date;
};

function ProgressAnalytics() {
  const [tasks, setTasks] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [sessions, setSessions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // FETCH ANALYTICS
  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError("");

      const headers = getAuthHeaders();

      const [taskRes, scheduleRes, focusRes] = await Promise.all([
        fetch(TASK_API, { headers }),
        fetch(SCHEDULE_API, { headers }),
        fetch(FOCUS_API, { headers }),
      ]);

      const responses = [taskRes, scheduleRes, focusRes];

      for (const response of responses) {
        if (!response.ok) {
          if (response.status === 401) {
            throw new Error("Session expired. Please login again.");
          }

          throw new Error("Unable to load analytics data.");
        }
      }

      const [taskData, scheduleData, focusData] = await Promise.all([
        taskRes.json(),
        scheduleRes.json(),
        focusRes.json(),
      ]);

      setTasks(getArray(taskData, "tasks"));
      setSchedules(getArray(scheduleData, "schedules"));
      setSessions(getArray(focusData, "sessions"));

    } catch (err) {
      console.error("Analytics error:", err);
      setError(err.message || "Unable to load analytics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  // TASK STATISTICS
  const completedTasks = tasks.filter(
    (task) => task.completed
  );

  const pendingTasks = tasks.length - completedTasks.length;

  const completionRate = tasks.length
    ? Math.round((completedTasks.length / tasks.length) * 100)
    : 0;

  // FOCUS STATISTICS
  const totalFocusMinutes = sessions.reduce(
    (total, session) =>
      total + (Number(session.duration) || 0),
    0
  );

  // DISPLAY MINUTES OR HOURS
  const totalFocusTime =
    totalFocusMinutes < 60
      ? `${totalFocusMinutes}m`
      : `${(totalFocusMinutes / 60).toFixed(1)}h`;

  // WEEKLY FOCUS ACTIVITY
  const weeklyData = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();

    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));

    const daySessions = sessions.filter((session) => {
      const sessionDate = getSessionDate(session);

      if (!sessionDate) return false;

      return (
        sessionDate.getDate() === date.getDate() &&
        sessionDate.getMonth() === date.getMonth() &&
        sessionDate.getFullYear() === date.getFullYear()
      );
    });

    const minutes = daySessions.reduce(
      (total, session) =>
        total + (Number(session.duration) || 0),
      0
    );

    return {
      day: date.toLocaleDateString("en-IN", {
        weekday: "short",
      }),
      minutes,
    };
  });

  const maxMinutes = Math.max(
    ...weeklyData.map((item) => item.minutes),
    60
  );

  // SUBJECT-WISE FOCUS PROGRESS
  const subjectData = Object.entries(
    sessions.reduce((result, session) => {
      const subject = session.subject || "Other";

      result[subject] =
        (result[subject] || 0) +
        (Number(session.duration) || 0);

      return result;
    }, {})
  ).sort((a, b) => b[1] - a[1]);

  // LOADING
  if (loading) {
    return (
      <main className="main-content analytics-page">
        <h1>Progress Analytics</h1>
        <p>Loading your progress...</p>
      </main>
    );
  }

  return (
    <main className="main-content analytics-page">

      {/* HEADER */}
      <div className="page-header">
        <div>
          <h1>Progress Analytics</h1>
          <p>
            Track your learning journey and achievements.
          </p>
        </div>

        <button
          type="button"
          className="analytics-refresh-btn"
          onClick={fetchAnalytics}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="analytics-error">
          {error}
        </div>
      )}

      {/* STATISTICS */}
      <div className="analytics-stats">

        <div className="analytics-stat-card">
          <span>Total Tasks</span>
          <h2>{tasks.length}</h2>
        </div>

        <div className="analytics-stat-card">
          <span>Completed Tasks</span>
          <h2>{completedTasks.length}</h2>
        </div>

        <div className="analytics-stat-card">
          <span>Focus Hours</span>
          <h2>{totalFocusTime}</h2>
        </div>

        <div className="analytics-stat-card">
          <span>Study Sessions</span>
          <h2>{sessions.length}</h2>
        </div>

      </div>

      {/* MAIN ANALYTICS */}
      <div className="analytics-main-grid">

        {/* TASK COMPLETION */}
        <section className="analytics-card">
          <h2>Task Completion</h2>

          <div
            className="progress-circle"
            style={{
              "--progress": `${completionRate}%`,
            }}
          >
            <span>{completionRate}%</span>
          </div>

          <div className="task-progress-details">

            <p>
              <span className="progress-dot completed-dot"></span>
              Completed: {completedTasks.length}
            </p>

            <p>
              <span className="progress-dot pending-dot"></span>
              Pending: {pendingTasks}
            </p>

          </div>
        </section>

        {/* WEEKLY FOCUS ACTIVITY */}
        <section className="analytics-card">
          <h2>Weekly Focus Activity</h2>

          <div className="weekly-chart">

            {weeklyData.map((item, index) => {

              const barHeight =
                item.minutes > 0
                  ? Math.max(
                      (item.minutes / maxMinutes) * 100,
                      8
                    )
                  : 0;

              return (
                <div
                  className="chart-column"
                  key={index}
                >

                  <div className="chart-bar-area">

                    <div
                      className="chart-bar"
                      style={{
                        height: `${barHeight}%`,
                      }}
                      title={`${item.minutes} minutes`}
                    ></div>

                  </div>

                  <span>{item.day}</span>

                  <small>{item.minutes}m</small>

                </div>
              );
            })}

          </div>
        </section>

      </div>

      {/* SUBJECT-WISE PROGRESS */}
      <section className="analytics-card subject-analytics">

        <h2>Subject-wise Focus Progress</h2>

        {subjectData.length === 0 ? (
          <p className="analytics-empty">
            Complete focus sessions to see subject progress.
          </p>
        ) : (

          subjectData.map(([subject, minutes]) => (

            <div
              className="subject-progress"
              key={subject}
            >

              <div className="subject-progress-heading">
                <strong>{subject}</strong>
                <span>{minutes} minutes</span>
              </div>

              <div className="subject-progress-track">

                <div
                  className="subject-progress-fill"
                  style={{
                    width: `${
                      totalFocusMinutes
                        ? (minutes / totalFocusMinutes) * 100
                        : 0
                    }%`,
                  }}
                ></div>

              </div>

            </div>

          ))

        )}

      </section>

      {/* STUDY OVERVIEW */}
      <section className="analytics-card">

        <h2>Study Overview</h2>

        <div className="overview-row">
          <span>Scheduled Study Sessions</span>
          <strong>{schedules.length}</strong>
        </div>

        <div className="overview-row">
          <span>Completed Focus Sessions</span>
          <strong>{sessions.length}</strong>
        </div>

        <div className="overview-row">
          <span>Total Focus Time</span>
          <strong>{totalFocusTime}</strong>
        </div>

      </section>

    </main>
  );
}

export default ProgressAnalytics;


import { useEffect, useState } from "react";

const API_URL = "https://studysync-backend-mtgo.onrender.com/api/focus";

// JWT authentication header
const getAuthHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("studysyncToken")}`,
});

function FocusTimer() {
  const [subject, setSubject] = useState("");
  const [duration, setDuration] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [sessions, setSessions] = useState([]);

  // Fetch saved sessions
  const fetchSessions = async () => {
    try {
      const response = await fetch(API_URL, {
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load sessions");
      }

      setSessions(data);
    } catch (error) {
      console.error("Error fetching sessions:", error);
      alert(error.message);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  // Timer countdown
  useEffect(() => {
    if (!isRunning) return;

    if (secondsLeft === 0) {
      setIsRunning(false);

      const saveCompletedSession = async () => {
        try {
          const response = await fetch(API_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...getAuthHeaders(),
            },
            body: JSON.stringify({
              subject,
              duration,
              completed: true,
            }),
          });

          const result = await response.json();

          if (!response.ok) {
            throw new Error(
              result.message || "Unable to save session"
            );
          }

          alert("Congratulations! Focus session completed 🎉");
          fetchSessions();
        } catch (error) {
          alert(error.message);
        }
      };

      saveCompletedSession();
      return;
    }

    const timer = setTimeout(() => {
      setSecondsLeft((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [isRunning, secondsLeft]);

  // Format timer
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;

  const formatTime = (value) => String(value).padStart(2, "0");

  // Start timer
  const handleStart = () => {
    if (!subject.trim()) {
      alert("Please enter your subject first!");
      return;
    }

    if (secondsLeft === 0) {
      setSecondsLeft(duration * 60);
    }

    setIsRunning(true);
  };

  // Pause timer
  const handlePause = () => {
    setIsRunning(false);
  };

  // Reset timer
  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(duration * 60);
  };

  // Change duration
  const handleDurationChange = (e) => {
    const value = Number(e.target.value);
    setDuration(value);
    setSecondsLeft(value * 60);
    setIsRunning(false);
  };

  // Delete session
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this focus session?")) return;

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to delete session"
        );
      }

      setSessions((prev) =>
        prev.filter((session) => session._id !== id)
      );

      alert("Focus session deleted!");
    } catch (error) {
      alert(error.message);
    }
  };

  const totalMinutes = sessions.reduce(
    (total, session) => total + session.duration,
    0
  );

  return (
    <main className="main-content focus-page">
      <div className="page-header">
        <div>
          <h1>Focus Timer</h1>
          <p>Stay focused. Make every minute count.</p>
        </div>
      </div>

      <div className="focus-stats">
        <div className="focus-stat-card">
          <span>Completed Sessions</span>
          <h2>{sessions.length}</h2>
        </div>

        <div className="focus-stat-card">
          <span>Total Focus Minutes</span>
          <h2>{totalMinutes}</h2>
        </div>
      </div>

      <div className="focus-timer-card">
        <div className="focus-label">FOCUS TIME</div>

        <div className="timer-display">
          {formatTime(minutes)}:{formatTime(seconds)}
        </div>

        <p className="timer-status">
          {isRunning
            ? "Stay focused. You are doing great!"
            : secondsLeft === 0
            ? "Session completed!"
            : "Ready for your next focus session?"}
        </p>

        <div className="focus-settings">
          <div>
            <label>Subject</label>
            <input
              type="text"
              placeholder="Enter subject name"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              disabled={isRunning}
            />
          </div>

          <div>
            <label>Focus Duration</label>
            <select
              value={duration}
              onChange={handleDurationChange}
              disabled={isRunning}
            >
              <option value={1}>1 Minutes</option>
              <option value={10}>10 Minutes</option>
              <option value={15}>15 Minutes</option>
              <option value={25}>25 Minutes</option>
              <option value={45}>45 Minutes</option>
              <option value={60}>60 Minutes</option>
            </select>
          </div>
        </div>

        <div className="focus-actions">
          {!isRunning ? (
            <button className="focus-start-btn" onClick={handleStart}>
              {secondsLeft === duration * 60 ? "Start Focus" : "Resume"}
            </button>
          ) : (
            <button className="focus-pause-btn" onClick={handlePause}>
              Pause
            </button>
          )}

          <button className="focus-reset-btn" onClick={handleReset}>
            Reset
          </button>
        </div>
      </div>

      <section className="focus-history">
        <h2>Focus Session History</h2>

        {sessions.length === 0 ? (
          <p className="empty-focus">
            No completed sessions yet. Start your first focus session!
          </p>
        ) : (
          <div className="focus-history-list">
            {sessions.map((session) => (
              <div className="focus-history-item" key={session._id}>
                <div>
                  <h3>{session.subject}</h3>
                  <p>{session.duration} minutes completed</p>
                  <small>
                    {new Date(session.completedAt).toLocaleString("en-IN")}
                  </small>
                </div>

                <button onClick={() => handleDelete(session._id)}>
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default FocusTimer;

import { useEffect, useState } from "react";
import "../App.css";

const API = "https://studysync-backend-mtgo.onrender.com/api/habits";

const authFetch = (url, options = {}) => {
  const token = localStorage.getItem("studysyncToken");
  return fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });
};

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getStreak = (dates) => {
  const completed = new Set(dates || []);
  const today = new Date();
  if (!completed.has(getToday())) today.setDate(today.getDate() - 1);

  let streak = 0;
  while (true) {
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    const dateString = `${year}-${month}-${day}`;
    if (!completed.has(dateString)) break;
    streak++;
    today.setDate(today.getDate() - 1);
  }
  return streak;
};

function HabitTracker() {
  const [habits, setHabits] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDays, setTargetDays] = useState("7");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const today = getToday();

  const fetchHabits = async () => {
    try {
      setError("");
      const response = await authFetch(API);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load habits");
      setHabits(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to connect to server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHabits();
  }, []);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setTargetDays("7");
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please enter a habit name.");
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      targetDays: Number(targetDays),
    };

    try {
      setError("");
      const response = await authFetch(
        editingId ? `${API}/${editingId}` : API,
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to save habit");
      resetForm();
      await fetchHabits();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (habit) => {
    setEditingId(habit._id);
    setTitle(habit.title);
    setDescription(habit.description || "");
    setTargetDays(String(habit.targetDays || 7));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggle = async (habit) => {
    try {
      setError("");
      const response = await authFetch(`${API}/${habit._id}/toggle`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: today }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to update habit");
      setHabits((previous) =>
        previous.map((item) => item._id === habit._id ? data : item)
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this habit?")) return;
    try {
      setError("");
      const response = await authFetch(`${API}/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to delete habit");
      if (editingId === id) resetForm();
      setHabits((previous) => previous.filter((habit) => habit._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const completedToday = habits.filter((habit) =>
    (habit.completedDates || []).includes(today)
  ).length;

  const totalCompletions = habits.reduce(
    (total, habit) => total + (habit.completedDates || []).length,
    0
  );

  const completionRate = habits.length
    ? Math.round((completedToday / habits.length) * 100)
    : 0;

  return (
    <div className="habit-page">
      <div className="habit-heading">
        <div>
          <h1>Habit Tracker</h1>
          <p>Build small habits. Achieve big goals.</p>
        </div>
        <div className="habit-date">
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long", day: "numeric", month: "long", year: "numeric",
          })}
        </div>
      </div>

      {error && <div className="habit-error">{error}</div>}

      <div className="habit-stats">
        <div className="habit-stat-card"><span>Total Habits</span><strong>{habits.length}</strong></div>
        <div className="habit-stat-card"><span>Completed Today</span><strong>{completedToday}</strong></div>
        <div className="habit-stat-card"><span>Today's Progress</span><strong>{completionRate}%</strong></div>
        <div className="habit-stat-card"><span>Total Completions</span><strong>{totalCompletions}</strong></div>
      </div>

      <div className="habit-form-card">
        <h2>{editingId ? "Edit Habit" : "Create New Habit"}</h2>
        <form onSubmit={handleSubmit} className="habit-form">
          <div className="habit-field">
            <label>Habit Name</label>
            <input type="text" placeholder="Example: Practice coding" value={title}
              onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="habit-field">
            <label>Description</label>
            <input type="text" placeholder="Enter a short description" value={description}
              onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="habit-field">
            <label>Weekly Target</label>
            <select value={targetDays} onChange={(e) => setTargetDays(e.target.value)}>
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <option key={day} value={day}>{day} {day === 1 ? "day" : "days"} per week</option>
              ))}
            </select>
          </div>
          <div className="habit-form-actions">
            <button type="submit" className="habit-primary-btn">{editingId ? "Update Habit" : "Add Habit"}</button>
            {editingId && <button type="button" className="habit-cancel-btn" onClick={resetForm}>Cancel</button>}
          </div>
        </form>
      </div>

      <div className="habit-list-heading">
        <div><h2>My Daily Habits</h2><p>Mark each habit when you complete it today.</p></div>
        <span>{completedToday}/{habits.length} completed</span>
      </div>

      {loading ? <p className="habit-empty">Loading habits...</p> :
        habits.length === 0 ? (
          <div className="habit-empty"><h3>No habits added yet</h3><p>Create your first habit using the form above.</p></div>
        ) : (
          <div className="habit-list">
            {habits.map((habit) => {
              const isCompleted = (habit.completedDates || []).includes(today);
              const streak = getStreak(habit.completedDates || []);
              return (
                <div className="habit-card" key={habit._id}>
                  <div className="habit-card-main">
                    <button type="button" className={`habit-check ${isCompleted ? "checked" : ""}`}
                      onClick={() => handleToggle(habit)}
                      aria-label={isCompleted ? "Undo completion" : "Mark complete"}>
                      {isCompleted ? "✓" : ""}
                    </button>
                    <div className="habit-card-info">
                      <h3 className={isCompleted ? "habit-done-title" : ""}>{habit.title}</h3>
                      <p>{habit.description || "Daily habit"}</p>
                      <div className="habit-meta">
                        <span>🎯 {habit.targetDays} days/week</span>
                        <span>🔥 {streak} day streak</span>
                      </div>
                    </div>
                  </div>
                  <div className="habit-card-actions">
                    <span className={`habit-status ${isCompleted ? "done" : ""}`}>{isCompleted ? "Completed" : "Pending"}</span>
                    <button type="button" onClick={() => handleEdit(habit)}>Edit</button>
                    <button type="button" className="habit-delete-btn" onClick={() => handleDelete(habit._id)}>Delete</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
    </div>
  );
}

export default HabitTracker;

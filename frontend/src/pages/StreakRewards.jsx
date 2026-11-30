
import { useEffect, useState } from "react";

const API_URL = "https://studysync-backend-mtgo.onrender.com/api/streaks";

const getAuthHeaders = (includeContentType = false) => {
  const token = localStorage.getItem("studysyncToken");

  return {
    ...(includeContentType && {
      "Content-Type": "application/json",
    }),
    Authorization: `Bearer ${token}`,
  };
};

function StreakRewards() {
  const [summary, setSummary] = useState({
    streaks: [],
    currentStreak: 0,
    bestStreak: 0,
    totalStudyMinutes: 0,
    totalCompletedGoals: 0,
    totalPoints: 0,
  });

  const [formData, setFormData] = useState({
    studyMinutes: "",
    completedGoals: "",
  });

  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchStreaks = async () => {
    try {
      const response = await fetch(API_URL, {
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load activities");
      }

      setSummary(data);
    } catch (error) {
      alert(error.message);
    }
  };

  useEffect(() => {
    fetchStreaks();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const studyMinutes = Number(formData.studyMinutes || 0);
    const completedGoals = Number(formData.completedGoals || 0);

    if (
      !Number.isInteger(studyMinutes) ||
      !Number.isInteger(completedGoals) ||
      studyMinutes < 0 ||
      completedGoals < 0 ||
      (studyMinutes === 0 && completedGoals === 0)
    ) {
      alert("Enter valid study minutes or completed goals");
      return;
    }

    setLoading(true);

    try {
      const url = editingId
        ? `${API_URL}/${editingId}`
        : `${API_URL}/log`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: getAuthHeaders(true),
        body: JSON.stringify({
          studyMinutes,
          completedGoals,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Operation failed");
      }

      alert(data.message);

      setFormData({
        studyMinutes: "",
        completedGoals: "",
      });

      setEditingId(null);
      await fetchStreaks();
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (streak) => {
    setEditingId(streak._id);

    setFormData({
      studyMinutes: String(streak.studyMinutes),
      completedGoals: String(streak.completedGoals),
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this study activity?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Delete failed");
      }

      alert(data.message);
      await fetchStreaks();
    } catch (error) {
      alert(error.message);
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData({
      studyMinutes: "",
      completedGoals: "",
    });
  };

  const achievements = [
    {
      title: "First Step",
      description: "Complete your first study day",
      unlocked: summary.bestStreak >= 1,
      icon: "🌱",
    },
    {
      title: "3 Day Streak",
      description: "Study for 3 consecutive days",
      unlocked: summary.bestStreak >= 3,
      icon: "🔥",
    },
    {
      title: "7 Day Champion",
      description: "Study for 7 consecutive days",
      unlocked: summary.bestStreak >= 7,
      icon: "🏆",
    },
    {
      title: "Study Master",
      description: "Complete 100 study minutes",
      unlocked: summary.totalStudyMinutes >= 100,
      icon: "📚",
    },
    {
      title: "Goal Getter",
      description: "Complete 10 study goals",
      unlocked: summary.totalCompletedGoals >= 10,
      icon: "🎯",
    },
    {
      title: "Point Collector",
      description: "Earn 100 points",
      unlocked: summary.totalPoints >= 100,
      icon: "⭐",
    },
  ];

  return (
    <div className="streak-page">
      <div className="page-header">
        <div>
          <h1>Study Streak & Rewards 🔥</h1>
          <p>Build your daily study habit and earn rewards.</p>
        </div>
      </div>

      <div className="streak-hero">
        <h2>Keep Learning, Keep Growing!</h2>
        <p>Every minute you study brings you closer to your goals.</p>
      </div>

      <div className="streak-stats">
        <div className="streak-stat-card">
          <h3>🔥 Current Streak</h3>
          <h2>{summary.currentStreak} Days</h2>
        </div>

        <div className="streak-stat-card">
          <h3>🏆 Best Streak</h3>
          <h2>{summary.bestStreak} Days</h2>
        </div>

        <div className="streak-stat-card">
          <h3>⏱️ Study Time</h3>
          <h2>{summary.totalStudyMinutes} Min</h2>
        </div>

        <div className="streak-stat-card">
          <h3>⭐ Total Points</h3>
          <h2>{summary.totalPoints}</h2>
        </div>
      </div>

      <div className="study-log-section">
        <h2>{editingId ? "Edit Study Activity" : "Record Study Activity"}</h2>

        <form onSubmit={handleSubmit}>
          <div className="study-log-inputs">
            <div>
              <label>Study Minutes</label>
              <input
                type="number"
                name="studyMinutes"
                min="0"
                step="1"
                placeholder="Example: 30"
                value={formData.studyMinutes}
                onChange={handleChange}
              />
            </div>

            <div>
              <label>Completed Goals</label>
              <input
                type="number"
                name="completedGoals"
                min="0"
                step="1"
                placeholder="Example: 2"
                value={formData.completedGoals}
                onChange={handleChange}
              />
            </div>
          </div>

          <button
            type="submit"
            className="record-study-btn"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : editingId
              ? "Update Activity"
              : "Record Activity"}
          </button>

          {editingId && (
            <button
              type="button"
              className="cancel-edit-btn"
              onClick={cancelEdit}
            >
              Cancel
            </button>
          )}
        </form>
      </div>

      <div className="achievement-section">
        <div className="achievement-heading">
          <h2>Achievements 🏅</h2>
        </div>

        <div className="achievement-grid">
          {achievements.map((item) => (
            <div
              className={`achievement-card ${
                item.unlocked ? "unlocked" : "locked"
              }`}
              key={item.title}
            >
              <h3>{item.icon} {item.title}</h3>
              <p>{item.description}</p>
              <span>
                {item.unlocked ? "✓ Unlocked" : "🔒 Locked"}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="study-history-section">
        <h2>Study History 📅</h2>

        {summary.streaks.length === 0 ? (
          <div className="no-study-history">
            <p>No study activities recorded yet.</p>
          </div>
        ) : (
          <div className="study-history-list">
            {summary.streaks.map((item) => (
              <div className="study-history-card" key={item._id}>
                <div>
                  <h3>
                    📅 {new Date(`${item.date}T00:00:00`).toLocaleDateString(
                      "en-IN",
                      {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      }
                    )}
                  </h3>

                  <p>Study Time: {item.studyMinutes} minutes</p>
                  <p>Completed Goals: {item.completedGoals}</p>
                  <p>Points: ⭐ {item.points}</p>
                </div>

                <div className="streak-history-actions">
                  <button
                    type="button"
                    className="streak-edit-btn"
                    onClick={() => handleEdit(item)}
                  >
                    ✏️ Edit
                  </button>

                  <button
                    type="button"
                    className="streak-delete-btn"
                    onClick={() => handleDelete(item._id)}
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default StreakRewards;

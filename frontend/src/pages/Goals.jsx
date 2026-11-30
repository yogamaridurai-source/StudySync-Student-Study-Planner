
import { useEffect, useState } from "react";

const API = "https://studysync-backend-mtgo.onrender.com/api/goals";

function Goals() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);

  const getAuthHeaders = (json = false) => ({
    ...(json ? { "Content-Type": "application/json" } : {}),
    Authorization: `Bearer ${localStorage.getItem("studysyncToken")}`,
  });

  const [form, setForm] = useState({
    title: "",
    subject: "",
    targetMinutes: "",
    completedMinutes: 0,
    date: new Date().toLocaleDateString("en-CA"),
  });

  // Fetch only logged-in user's goals
  const fetchGoals = async () => {
    try {
      const response = await fetch(API, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) throw new Error("Failed to fetch goals");

      const data = await response.json();
      setGoals(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      alert("Unable to load goals. Check backend connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Add or update goal
  const handleSubmit = async (e) => {
    e.preventDefault();

    const target = Number(form.targetMinutes);
    const completed = Number(form.completedMinutes);

    if (
      !form.title.trim() ||
      !form.subject.trim() ||
      !form.date ||
      !Number.isInteger(target) ||
      target < 1 ||
      !Number.isInteger(completed) ||
      completed < 0 ||
      completed > target
    ) {
      alert("Enter valid goal details. Completed minutes cannot exceed target.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      subject: form.subject.trim(),
      targetMinutes: target,
      completedMinutes: completed,
      date: form.date,
    };

    try {
      const response = await fetch(
        editId ? `${API}/${editId}` : API,
        {
          method: editId ? "PUT" : "POST",
          headers: getAuthHeaders(true),
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) throw new Error("Unable to save goal");

      await fetchGoals();
      resetForm();
    } catch (error) {
      console.error(error);
      alert("Unable to save goal. Please try again.");
    }
  };

  // Edit goal
  const handleEdit = (goal) => {
    setEditId(goal._id);
    setForm({
      title: goal.title,
      subject: goal.subject,
      targetMinutes: goal.targetMinutes,
      completedMinutes: goal.completedMinutes,
      date: String(goal.date).split("T")[0],
    });
    setShowForm(true);
  };

  // Delete goal
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this goal?")) {
      return;
    }

    try {
      const response = await fetch(`${API}/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      if (!response.ok) throw new Error("Delete failed");

      setGoals((prev) => prev.filter((goal) => goal._id !== id));
    } catch (error) {
      console.error(error);
      alert("Unable to delete goal.");
    }
  };

  // Update completed minutes directly
  const updateProgress = async (goal, value) => {
    const completed = Number(value);

    if (
      !Number.isInteger(completed) ||
      completed < 0 ||
      completed > goal.targetMinutes
    ) {
      alert(`Enter a value between 0 and ${goal.targetMinutes}.`);
      return;
    }

    try {
      const response = await fetch(`${API}/${goal._id}`, {
        method: "PUT",
        headers: getAuthHeaders(true),
        body: JSON.stringify({
          completedMinutes: completed,
        }),
      });

      if (!response.ok) throw new Error("Progress update failed");

      const updated = await response.json();

      setGoals((prev) =>
        prev.map((item) =>
          item._id === goal._id ? updated : item
        )
      );
    } catch (error) {
      console.error(error);
      alert("Unable to update progress.");
    }
  };

  const resetForm = () => {
    setForm({
      title: "",
      subject: "",
      targetMinutes: "",
      completedMinutes: 0,
      date: new Date().toLocaleDateString("en-CA"),
    });
    setEditId(null);
    setShowForm(false);
  };

  const totalGoals = goals.length;

  const completedGoals = goals.filter(
    (goal) => goal.completedMinutes >= goal.targetMinutes
  ).length;

  const totalTarget = goals.reduce(
    (sum, goal) => sum + Number(goal.targetMinutes || 0),
    0
  );

  const totalCompleted = goals.reduce(
    (sum, goal) => sum + Number(goal.completedMinutes || 0),
    0
  );

  const overallProgress =
    totalTarget > 0
      ? Math.min(100, Math.round((totalCompleted / totalTarget) * 100))
      : 0;

  return (
    <div className="goals-page">
      <div className="page-header">
        <div>
          <h1>Daily Study Goals</h1>
          <p>Set targets, track your progress and achieve more.</p>
        </div>

        <button
          className="goal-add-btn"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setShowForm(true);
            }
          }}
        >
          {showForm ? "✕ Close" : "+ Add Goal"}
        </button>
      </div>

      {/* Statistics */}
      <div className="goal-stats">
        <div className="goal-stat-card">
          <h3>{totalGoals}</h3>
          <p>Total Goals</p>
        </div>

        <div className="goal-stat-card">
          <h3>{completedGoals}</h3>
          <p>Completed Goals</p>
        </div>

        <div className="goal-stat-card">
          <h3>{totalCompleted} min</h3>
          <p>Studied Minutes</p>
        </div>

        <div className="goal-stat-card">
          <h3>{overallProgress}%</h3>
          <p>Overall Progress</p>
        </div>
      </div>

      {/* Overall Progress */}
      <div className="goal-overall-card">
        <div className="goal-overall-heading">
          <h2>Overall Goal Progress</h2>
          <strong>{overallProgress}%</strong>
        </div>

        <div className="goal-progress-track">
          <div
            className="goal-progress-fill"
            style={{ width: `${overallProgress}%` }}
          ></div>
        </div>

        <p>
          {totalCompleted} of {totalTarget} study minutes completed
        </p>
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form className="goal-form" onSubmit={handleSubmit}>
          <h2>{editId ? "Edit Goal" : "Create New Goal"}</h2>

          <label>Goal Title</label>
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="Example: Complete JavaScript"
            required
          />

          <label>Subject</label>
          <input
            name="subject"
            value={form.subject}
            onChange={handleChange}
            placeholder="Example: Web Technology"
            required
          />

          <label>Target Minutes</label>
          <input
            type="number"
            name="targetMinutes"
            min="1"
            value={form.targetMinutes}
            onChange={handleChange}
            placeholder="Example: 120"
            required
          />

          <label>Completed Minutes</label>
          <input
            type="number"
            name="completedMinutes"
            min="0"
            value={form.completedMinutes}
            onChange={handleChange}
          />

          <label>Goal Date</label>
          <input
            type="date"
            name="date"
            value={form.date}
            onChange={handleChange}
            required
          />

          <div className="goal-form-actions">
            <button type="submit" className="goal-save-btn">
              {editId ? "Update Goal" : "Save Goal"}
            </button>

            <button
              type="button"
              className="goal-cancel-btn"
              onClick={resetForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Goal List */}
      <div className="goal-list-section">
        <h2>My Study Goals</h2>

        {loading ? (
          <p>Loading goals...</p>
        ) : goals.length === 0 ? (
          <div className="goal-empty">
            <h3>No Study Goals Yet</h3>
            <p>Create your first goal and start tracking your progress.</p>
          </div>
        ) : (
          <div className="goal-grid">
            {goals.map((goal) => {
              const percentage =
                goal.targetMinutes > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (goal.completedMinutes / goal.targetMinutes) * 100
                      )
                    )
                  : 0;

              return (
                <div className="goal-card" key={goal._id}>
                  <div className="goal-card-heading">
                    <div>
                      <h3>{goal.title}</h3>
                      <p>{goal.subject}</p>
                    </div>

                    <span
                      className={
                        percentage === 100
                          ? "goal-completed-badge"
                          : "goal-pending-badge"
                      }
                    >
                      {percentage === 100 ? "Completed" : "In Progress"}
                    </span>
                  </div>

                  <p className="goal-date">
                    📅 {String(goal.date).split("T")[0]}
                  </p>

                  <div className="goal-progress-info">
                    <span>Progress</span>
                    <strong>{percentage}%</strong>
                  </div>

                  <div className="goal-progress-track">
                    <div
                      className="goal-progress-fill"
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>

                  <p className="goal-minutes">
                    {goal.completedMinutes} / {goal.targetMinutes} minutes
                  </p>

                  <label className="goal-update-label">
                    Update Completed Minutes
                  </label>

                  <input
                    className="goal-progress-input"
                    type="number"
                    min="0"
                    max={goal.targetMinutes}
                    defaultValue={goal.completedMinutes}
                    key={`${goal._id}-${goal.completedMinutes}`}
                    onBlur={(e) => {
                      if (
                        Number(e.target.value) !== goal.completedMinutes
                      ) {
                        updateProgress(goal, e.target.value);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        e.target.blur();
                      }
                    }}
                  />

                  <div className="goal-card-actions">
                    <button
                      className="goal-edit-btn"
                      onClick={() => handleEdit(goal)}
                    >
                      Edit
                    </button>

                    <button
                      className="goal-delete-btn"
                      onClick={() => handleDelete(goal._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Goals;

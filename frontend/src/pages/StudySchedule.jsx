
import { useEffect, useState } from "react";

const API_URL = "https://studysync-backend-mtgo.onrender.com/api/schedules";

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

// JWT authentication header
const getAuthHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("studysyncToken")}`,
});

function StudySchedule() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    subject: "",
    day: "Monday",
    startTime: "",
    endTime: "",
  });

  // Fetch schedules from MongoDB
  const fetchSchedules = async () => {
    try {
      setLoading(true);

      const response = await fetch(API_URL, {
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load schedules");
      }

      setSchedules(data);
    } catch (error) {
      console.error(error);
      alert(error.message || "Unable to load study schedules");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedules();
  }, []);

  // Handle input changes
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Add or update schedule
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.startTime >= formData.endTime) {
      alert("End time must be later than start time");
      return;
    }

    try {
      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const method = editingId ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Operation failed");
      }

      alert(
        editingId
          ? "Schedule updated successfully!"
          : "Study session added successfully!"
      );

      resetForm();
      fetchSchedules();
    } catch (error) {
      alert(error.message);
    }
  };

  // Edit schedule
  const handleEdit = (schedule) => {
    setFormData({
      title: schedule.title,
      subject: schedule.subject,
      day: schedule.day,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
    });

    setEditingId(schedule._id);
    setShowForm(true);
  };

  // Delete schedule
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this session?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Delete failed");
      }

      setSchedules((prev) =>
        prev.filter((item) => item._id !== id)
      );

      alert("Study session deleted!");
    } catch (error) {
      alert(error.message);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      subject: "",
      day: "Monday",
      startTime: "",
      endTime: "",
    });

    setEditingId(null);
    setShowForm(false);
  };

  const totalSessions = schedules.length;

  const today =
    days[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];

  const todaySessions = schedules.filter(
    (item) => item.day === today
  ).length;

  return (
    <main className="main-content schedule-page">
      <header className="top-header">
        <div>
          <h1>Study Timetable</h1>
          <p>Plan your week and make every study hour count.</p>
        </div>

        <button
          className="add-task-btn"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          + Add Session
        </button>
      </header>

      <section className="schedule-stats">
        <div className="schedule-stat-card">
          <span>Total Sessions</span>
          <h2>{totalSessions}</h2>
        </div>

        <div className="schedule-stat-card">
          <span>Today's Sessions</span>
          <h2>{todaySessions}</h2>
        </div>

        <div className="schedule-stat-card">
          <span>Study Days</span>
          <h2>
            {new Set(schedules.map((item) => item.day)).size}
          </h2>
        </div>
      </section>

      {showForm && (
        <section className="schedule-form-card">
          <h2>{editingId ? "Edit Session" : "Add Study Session"}</h2>

          <form onSubmit={handleSubmit}>
            <div className="schedule-form-grid">
              <input
                type="text"
                name="title"
                placeholder="Study topic"
                value={formData.title}
                onChange={handleChange}
                required
              />

              <input
                type="text"
                name="subject"
                placeholder="Subject name"
                value={formData.subject}
                onChange={handleChange}
                required
              />

              <select
                name="day"
                value={formData.day}
                onChange={handleChange}
              >
                {days.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>

              <div>
                <label>Start Time</label>
                <input
                  type="time"
                  name="startTime"
                  value={formData.startTime}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <label>End Time</label>
                <input
                  type="time"
                  name="endTime"
                  value={formData.endTime}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="schedule-form-actions">
              <button type="submit" className="add-task-btn">
                {editingId ? "Update Session" : "Save Session"}
              </button>

              <button
                type="button"
                className="cancel-btn"
                onClick={resetForm}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="weekly-schedule">
        <h2>Weekly Schedule</h2>

        {loading ? (
          <p>Loading schedules...</p>
        ) : (
          <div className="schedule-day-grid">
            {days.map((day) => {
              const daySchedules = schedules
                .filter((item) => item.day === day)
                .sort((a, b) =>
                  a.startTime.localeCompare(b.startTime)
                );

              return (
                <div className="schedule-day-card" key={day}>
                  <div className="schedule-day-heading">
                    <h3>{day}</h3>
                    <span>{daySchedules.length} sessions</span>
                  </div>

                  {daySchedules.length === 0 ? (
                    <p className="empty-schedule">
                      No sessions planned
                    </p>
                  ) : (
                    daySchedules.map((item) => (
                      <div
                        className="session-card"
                        key={item._id}
                      >
                        <h4>{item.title}</h4>
                        <p>{item.subject}</p>

                        <span className="session-time">
                          {item.startTime} - {item.endTime}
                        </span>

                        <div className="session-actions">
                          <button onClick={() => handleEdit(item)}>
                            Edit
                          </button>

                          <button
                            onClick={() => handleDelete(item._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default StudySchedule;

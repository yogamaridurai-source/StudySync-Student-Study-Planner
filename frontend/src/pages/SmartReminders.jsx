import { useEffect, useState } from "react";

const API_URL = "https://studysync-backend-mtgo.onrender.com/api/reminders";

const getAuthHeaders = (includeContentType = false) => {
  const token = localStorage.getItem("studysyncToken");

  return {
    ...(includeContentType && {
      "Content-Type": "application/json",
    }),
    Authorization: `Bearer ${token}`,
  };
};

function SmartReminders() {
  const [reminders, setReminders] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    subject: "",
    reminderDate: "",
    reminderTime: "",
  });

  const fetchReminders = async () => {
    try {
      const response = await fetch(API_URL, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error("Unable to fetch reminders");
      }

      const data = await response.json();
      setReminders(Array.isArray(data) ? data : data.reminders || []);
    } catch (error) {
      console.error("Error fetching reminders:", error);
    }
  };

  useEffect(() => {
    fetchReminders();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: getAuthHeaders(true),
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Unable to save reminder");
      }

      alert(
        editingId
          ? "Reminder updated successfully!"
          : "Reminder added successfully!"
      );

      resetForm();
      await fetchReminders();
    } catch (error) {
      alert(error.message);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      subject: "",
      reminderDate: "",
      reminderTime: "",
    });

    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (reminder) => {
    setFormData({
      title: reminder.title,
      subject: reminder.subject,
      reminderDate: reminder.reminderDate?.slice(0, 10) || "",
      reminderTime: reminder.reminderTime,
    });

    setEditingId(reminder._id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this reminder?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error("Unable to delete reminder");
      }

      await fetchReminders();
    } catch (error) {
      alert(error.message);
    }
  };

  const enableNotifications = async () => {
    if (!("Notification" in window)) {
      alert("This browser does not support notifications.");
      return;
    }

    const permission = await Notification.requestPermission();

    if (permission === "granted") {
      alert("Browser notifications enabled!");
    } else {
      alert("Notification permission was not granted.");
    }
  };

  // Check reminders every 15 seconds
  useEffect(() => {
    const checkReminders = async () => {
      if (
        !("Notification" in window) ||
        Notification.permission !== "granted"
      ) {
        return;
      }

      try {
        const response = await fetch(API_URL, {
          headers: getAuthHeaders(),
        });

        if (!response.ok) {
          return;
        }

        const data = await response.json();
        const userReminders = Array.isArray(data)
          ? data
          : data.reminders || [];

        const now = new Date();

        for (const reminder of userReminders) {
          const scheduledAt = new Date(
            `${reminder.reminderDate?.slice(0, 10)}T${reminder.reminderTime}:00`
          );

          if (!reminder.notified && scheduledAt <= now) {
            new Notification("StudySync Reminder", {
              body: `${reminder.title} - ${reminder.subject}`,
            });

            await fetch(`${API_URL}/${reminder._id}`, {
              method: "PUT",
              headers: getAuthHeaders(true),
              body: JSON.stringify({ notified: true }),
            });
          }
        }

        await fetchReminders();
      } catch (error) {
        console.error("Reminder notification error:", error);
      }
    };

    checkReminders();

    const interval = setInterval(checkReminders, 15000);

    return () => clearInterval(interval);
  }, []);

  const today = new Date().toLocaleDateString("en-CA");

  return (
    <main className="main-content reminders-page">
      <div className="page-header">
        <div>
          <h1>Smart Study Reminders</h1>
          <p>Never miss your study goals and important tasks.</p>
        </div>

        <button
          className="add-task-btn"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          + Add Reminder
        </button>
      </div>

      <div className="reminder-toolbar">
        <div>
          <h3>🔔 Stay on Track</h3>
          <p>Get notified when your study time arrives.</p>
        </div>

        <button
          className="notification-enable-btn"
          onClick={enableNotifications}
        >
          Enable Notifications
        </button>
      </div>

      {showForm && (
        <div className="reminder-form-card">
          <h2>{editingId ? "Edit Reminder" : "Create Reminder"}</h2>

          <form onSubmit={handleSubmit}>
            <div className="reminder-form-grid">
              <input
                type="text"
                name="title"
                placeholder="Reminder title"
                value={formData.title}
                onChange={handleChange}
                required
              />

              <input
                type="text"
                name="subject"
                placeholder="Subject"
                value={formData.subject}
                onChange={handleChange}
                required
              />

              <input
                type="date"
                name="reminderDate"
                min={editingId ? undefined : today}
                value={formData.reminderDate}
                onChange={handleChange}
                required
              />

              <input
                type="time"
                name="reminderTime"
                value={formData.reminderTime}
                onChange={handleChange}
                required
              />
            </div>

            <div className="reminder-form-actions">
              <button type="submit" className="add-task-btn">
                {editingId ? "Save Reminder" : "Create Reminder"}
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
        </div>
      )}

      <div className="reminder-stats">
        <div className="reminder-stat-card">
          <h3>{reminders.length}</h3>
          <p>Total Reminders</p>
        </div>

        <div className="reminder-stat-card">
          <h3>{reminders.filter((r) => !r.notified).length}</h3>
          <p>Pending Reminders</p>
        </div>

        <div className="reminder-stat-card">
          <h3>{reminders.filter((r) => r.notified).length}</h3>
          <p>Notifications Sent</p>
        </div>
      </div>

      <section className="reminder-list-section">
        <h2>Your Reminders</h2>

        {reminders.length === 0 ? (
          <div className="empty-reminders">
            <h3>🔔 No reminders yet</h3>
            <p>Create your first study reminder!</p>
          </div>
        ) : (
          <div className="reminder-grid">
            {reminders.map((reminder) => {
              const scheduledAt = new Date(
                `${reminder.reminderDate?.slice(0, 10)}T${reminder.reminderTime}:00`
              );

              const isPast = scheduledAt <= new Date();

              return (
                <div className="reminder-card" key={reminder._id}>
                  <div className="reminder-card-top">
                    <span className="reminder-icon">🔔</span>

                    <span
                      className={`reminder-status ${
                        reminder.notified
                          ? "sent"
                          : isPast
                          ? "due"
                          : "upcoming"
                      }`}
                    >
                      {reminder.notified
                        ? "Sent"
                        : isPast
                        ? "Due"
                        : "Upcoming"}
                    </span>
                  </div>

                  <h3>{reminder.title}</h3>
                  <p className="reminder-subject">{reminder.subject}</p>

                  <div className="reminder-date-time">
                    <span>📅 {reminder.reminderDate?.slice(0, 10)}</span>
                    <span>🕒 {reminder.reminderTime}</span>
                  </div>

                  <div className="reminder-card-actions">
                    <button onClick={() => handleEdit(reminder)}>
                      Edit
                    </button>

                    <button
                      className="delete-reminder-btn"
                      onClick={() => handleDelete(reminder._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default SmartReminders;
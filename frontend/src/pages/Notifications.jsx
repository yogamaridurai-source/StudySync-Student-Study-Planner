
import { useEffect, useState } from "react";

const API = "https://studysync-backend-mtgo.onrender.com/api";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(false);

  const getAuthHeaders = (json = false) => {
    const token = localStorage.getItem("studysyncToken");

    return {
      ...(json ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${token}`,
    };
  };

  const getArray = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.tasks)) return data.tasks;
    if (Array.isArray(data?.exams)) return data.exams;
    if (Array.isArray(data?.reminders)) return data.reminders;
    if (Array.isArray(data?.notifications)) return data.notifications;
    return [];
  };

  // Fetch only this user's notifications
  const fetchNotifications = async () => {
    const response = await fetch(`${API}/notifications`, {
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error("Unable to fetch notifications");
    }

    const data = await response.json();
    setNotifications(getArray(data));
  };

  // Generate notifications from this user's tasks, exams and reminders
  const generateNotifications = async () => {
    setLoading(true);

    try {
      const headers = getAuthHeaders();

      const [taskRes, examRes, reminderRes, notificationRes] =
        await Promise.all([
          fetch(`${API}/tasks`, { headers }),
          fetch(`${API}/exams`, { headers }),
          fetch(`${API}/reminders`, { headers }),
          fetch(`${API}/notifications`, { headers }),
        ]);

      if (
        !taskRes.ok ||
        !examRes.ok ||
        !reminderRes.ok ||
        !notificationRes.ok
      ) {
        throw new Error("Unable to load notification data");
      }

      const tasks = getArray(await taskRes.json());
      const exams = getArray(await examRes.json());
      const reminders = getArray(await reminderRes.json());
      const existing = getArray(await notificationRes.json());

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const candidates = [];

      // Task notifications
      tasks.forEach((task) => {
        if (task.completed || !task.dueDate) return;

        const dueDate = new Date(task.dueDate);
        if (Number.isNaN(dueDate.getTime())) return;

        dueDate.setHours(0, 0, 0, 0);

        const daysLeft = Math.ceil(
          (dueDate - today) / (1000 * 60 * 60 * 24)
        );

        if (daysLeft <= 3) {
          candidates.push({
            type: "task",
            sourceId: String(task._id),
            title: "Task Reminder",
            message:
              daysLeft < 0
                ? `${task.title} is overdue. Complete it soon!`
                : daysLeft === 0
                ? `${task.title} is due today!`
                : `${task.title} is due in ${daysLeft} day(s).`,
            priority: task.priority || "Medium",
          });
        }
      });

      // Exam notifications
      exams.forEach((exam) => {
        if (!exam.examDate) return;

        const examDate = new Date(exam.examDate);
        if (Number.isNaN(examDate.getTime())) return;

        examDate.setHours(0, 0, 0, 0);

        const daysLeft = Math.ceil(
          (examDate - today) / (1000 * 60 * 60 * 24)
        );

        if (daysLeft >= 0 && daysLeft <= 7) {
          candidates.push({
            type: "exam",
            sourceId: String(exam._id),
            title: "Upcoming Exam",
            message:
              daysLeft === 0
                ? `${exam.examName} exam is today!`
                : `${exam.examName} exam is in ${daysLeft} day(s).`,
            priority: "High",
          });
        }
      });

      // Reminder notifications
      reminders.forEach((reminder) => {
        if (
          reminder.notified ||
          !reminder.reminderDate ||
          !reminder.reminderTime
        ) {
          return;
        }

        const reminderDate = new Date(
          `${reminder.reminderDate}T${reminder.reminderTime}`
        );

        if (
          Number.isNaN(reminderDate.getTime()) ||
          reminderDate < new Date()
        ) {
          return;
        }

        candidates.push({
          type: "reminder",
          sourceId: String(reminder._id),
          title: "Study Reminder",
          message: `${reminder.title} - ${reminder.subject}`,
          priority: "Medium",
        });
      });

      // Save only notifications that do not already exist
      for (const candidate of candidates) {
        const alreadyExists = existing.some(
          (item) =>
            item.type === candidate.type &&
            item.sourceId === candidate.sourceId
        );

        if (!alreadyExists) {
          const response = await fetch(`${API}/notifications`, {
            method: "POST",
            headers: getAuthHeaders(true),
            body: JSON.stringify(candidate),
          });

          if (!response.ok) {
            throw new Error("Unable to save notification");
          }
        }
      }

      await fetchNotifications();
    } catch (error) {
      console.error("Notification Error:", error);
      alert("Unable to load notifications. Check backend connection.");
    } finally {
      setLoading(false);
    }
  };

  // Mark one notification as read
  const markAsRead = async (id) => {
    try {
      const response = await fetch(`${API}/notifications/${id}`, {
        method: "PUT",
        headers: getAuthHeaders(true),
        body: JSON.stringify({ read: true }),
      });

      if (!response.ok) {
        throw new Error("Update failed");
      }

      const updated = await response.json();

      setNotifications((prev) =>
        prev.map((item) => (item._id === id ? updated : item))
      );
    } catch (error) {
      console.error(error);
      alert("Unable to update notification.");
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    try {
      const unread = notifications.filter((item) => !item.read);

      await Promise.all(
        unread.map((item) =>
          fetch(`${API}/notifications/${item._id}`, {
            method: "PUT",
            headers: getAuthHeaders(true),
            body: JSON.stringify({ read: true }),
          }).then((response) => {
            if (!response.ok) {
              throw new Error("Update failed");
            }
            return response.json();
          })
        )
      );

      await fetchNotifications();
    } catch (error) {
      console.error(error);
      alert("Unable to mark all as read.");
    }
  };

  // Delete notification
  const deleteNotification = async (id) => {
    if (!window.confirm("Delete this notification?")) return;

    try {
      const response = await fetch(`${API}/notifications/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error("Delete failed");
      }

      setNotifications((prev) =>
        prev.filter((item) => item._id !== id)
      );
    } catch (error) {
      console.error(error);
      alert("Unable to delete notification.");
    }
  };

  useEffect(() => {
    generateNotifications();
  }, []);

  const filteredNotifications = notifications.filter((item) => {
    if (filter === "unread") return !item.read;
    if (filter === "task") return item.type === "task";
    if (filter === "exam") return item.type === "exam";
    if (filter === "reminder") return item.type === "reminder";
    return true;
  });

  const unreadCount = notifications.filter(
    (item) => !item.read
  ).length;

  const readCount = notifications.length - unreadCount;

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="notifications-page">
      <div className="page-header">
        <div>
          <h1>Notification Center</h1>
          <p>Stay updated with your study activities.</p>
        </div>

        <button
          className="notification-refresh-btn"
          onClick={generateNotifications}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      <div className="notification-stats">
        <div className="notification-stat-card">
          <h3>{notifications.length}</h3>
          <p>Total Notifications</p>
        </div>

        <div className="notification-stat-card">
          <h3>{unreadCount}</h3>
          <p>Unread</p>
        </div>

        <div className="notification-stat-card">
          <h3>{readCount}</h3>
          <p>Read</p>
        </div>
      </div>

      <div className="notification-toolbar">
        <div className="notification-filters">
          {["all", "unread", "task", "exam", "reminder"].map((item) => (
            <button
              key={item}
              className={filter === item ? "active" : ""}
              onClick={() => setFilter(item)}
            >
              {item.charAt(0).toUpperCase() + item.slice(1)}
            </button>
          ))}
        </div>

        <button
          className="mark-all-btn"
          onClick={markAllAsRead}
          disabled={unreadCount === 0}
        >
          ✓ Mark All as Read
        </button>
      </div>

      <div className="notification-list">
        {filteredNotifications.length === 0 ? (
          <div className="notification-empty">
            <h3>No Notifications</h3>
            <p>You're all caught up!</p>
          </div>
        ) : (
          filteredNotifications.map((item) => (
            <div
              className={`notification-card ${
                item.read ? "read" : "unread"
              }`}
              key={item._id}
            >
              <div className="notification-icon">
                {item.type === "task"
                  ? "📝"
                  : item.type === "exam"
                  ? "📚"
                  : "⏰"}
              </div>

              <div className="notification-content">
                <div className="notification-title-row">
                  <h3>{item.title}</h3>

                  {!item.read && (
                    <span className="unread-dot"></span>
                  )}
                </div>

                <p>{item.message}</p>

                <div className="notification-meta">
                  <span>{item.type}</span>
                  <span>{formatDate(item.createdAt)}</span>
                  <span>{item.priority}</span>
                </div>
              </div>

              <div className="notification-actions">
                {!item.read && (
                  <button
                    className="mark-read-btn"
                    onClick={() => markAsRead(item._id)}
                  >
                    Mark Read
                  </button>
                )}

                <button
                  className="notification-delete-btn"
                  onClick={() => deleteNotification(item._id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Notifications;

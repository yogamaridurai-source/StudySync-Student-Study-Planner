
import { useEffect, useState } from "react";

const API_URL = "https://studysync-backend-mtgo.onrender.com/api/exams";

const getAuthHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("studysyncToken")}`,
});

const emptyForm = {
  examName: "",
  subject: "",
  examDate: "",
  description: "",
};

// Get YYYY-MM-DD safely from MongoDB ISO date or date string
const getDateOnly = (date) => {
  if (!date) return "";

  if (typeof date === "string") {
    return date.slice(0, 10);
  }

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Today's local date
const getTodayDate = () => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Format exam date without timezone shifting
const formatExamDate = (date) => {
  const dateOnly = getDateOnly(date);

  if (!dateOnly) return "Invalid date";

  const [year, month, day] = dateOnly.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Calculate remaining days safely
const getRemainingDays = (date) => {
  const examDate = getDateOnly(date);

  if (!examDate) return null;

  const [year, month, day] = examDate.split("-").map(Number);

  const examTime = Date.UTC(year, month - 1, day);

  const today = new Date();

  const todayTime = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  return Math.round((examTime - todayTime) / (1000 * 60 * 60 * 24));
};

function ExamCountdown() {
  const [exams, setExams] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState(emptyForm);

  // FETCH EXAMS
  const fetchExams = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL, {
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load exams");
      }

      const examList = Array.isArray(data)
        ? data
        : data.exams || [];

      setExams(examList);
    } catch (err) {
      setError(err.message || "Unable to load exams");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExams();
  }, []);

  // HANDLE INPUT
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // ADD OR UPDATE EXAM
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to save exam");
      }

      alert(
        editingId
          ? "Exam updated successfully!"
          : "Exam added successfully!"
      );

      setFormData(emptyForm);
      setEditingId(null);
      setShowForm(false);

      await fetchExams();
    } catch (err) {
      alert(err.message || "Unable to save exam");
    }
  };

  // EDIT EXAM
  const handleEdit = (exam) => {
    setFormData({
      examName: exam.examName || "",
      subject: exam.subject || "",
      examDate: getDateOnly(exam.examDate),
      description: exam.description || "",
    });

    setEditingId(exam._id);
    setShowForm(true);
  };

  // DELETE EXAM
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this exam?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to delete exam");
      }

      setExams((previous) =>
        previous.filter((exam) => exam._id !== id)
      );

      alert("Exam deleted successfully!");
    } catch (err) {
      alert(err.message || "Unable to delete exam");
    }
  };

  // CANCEL FORM
  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData(emptyForm);
  };

  // SEPARATE UPCOMING AND COMPLETED EXAMS
  const validExams = exams.filter(
    (exam) => getRemainingDays(exam.examDate) !== null
  );

  const upcomingExams = validExams
    .filter((exam) => getRemainingDays(exam.examDate) >= 0)
    .sort(
      (a, b) =>
        getRemainingDays(a.examDate) -
        getRemainingDays(b.examDate)
    );

  const completedExams = validExams
    .filter((exam) => getRemainingDays(exam.examDate) < 0)
    .sort(
      (a, b) =>
        getRemainingDays(b.examDate) -
        getRemainingDays(a.examDate)
    );

  // REUSABLE EXAM CARD
  const renderExamCard = (exam, completed = false) => {
    const days = getRemainingDays(exam.examDate);

    return (
      <div className="exam-card" key={exam._id}>
        <div className="exam-card-top">
          <span className="exam-icon">
            {completed ? "✓" : "📚"}
          </span>

          <span
            className={
              completed
                ? "completed-label"
                : "exam-countdown"
            }
          >
            {completed
              ? "Exam Completed"
              : days === 0
              ? "Today!"
              : `${days} Days Left`}
          </span>
        </div>

        <h3>{exam.examName}</h3>

        <p className="exam-subject">
          {exam.subject}
        </p>

        <p className="exam-date">
          📅 {formatExamDate(exam.examDate)}
        </p>

        {exam.description && (
          <p className="exam-description">
            {exam.description}
          </p>
        )}

        <div className="exam-actions">
          <button
            type="button"
            onClick={() => handleEdit(exam)}
          >
            Edit
          </button>

          <button
            type="button"
            onClick={() => handleDelete(exam._id)}
          >
            Delete
          </button>
        </div>
      </div>
    );
  };

  return (
    <main className="main-content exam-page">

      {/* HEADER */}
      <div className="page-header">
        <div>
          <h1>Exam Countdown</h1>
          <p>Stay prepared. Every exam starts with a plan.</p>
        </div>

        <div className="exam-header-actions">
          <button
            type="button"
            className="exam-refresh-btn"
            onClick={fetchExams}
            disabled={loading}
          >
            ↻ Refresh
          </button>

          <button
            type="button"
            className="add-task-btn"
            onClick={() => {
              if (showForm && !editingId) {
                handleCancel();
              } else {
                setFormData(emptyForm);
                setEditingId(null);
                setShowForm(true);
              }
            }}
          >
            + Add Exam
          </button>
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div className="exam-error">
          {error}
          <button onClick={fetchExams}>Try Again</button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="exam-stats">
        <div className="exam-stat-card">
          <span>Total Exams</span>
          <h2>{exams.length}</h2>
        </div>

        <div className="exam-stat-card">
          <span>Upcoming Exams</span>
          <h2>{upcomingExams.length}</h2>
        </div>

        <div className="exam-stat-card">
          <span>Completed Exams</span>
          <h2>{completedExams.length}</h2>
        </div>
      </div>

      {/* ADD / EDIT FORM */}
      {showForm && (
        <div className="exam-form-card">
          <h2>
            {editingId ? "Edit Exam" : "Add New Exam"}
          </h2>

          <form onSubmit={handleSubmit}>
            <div className="exam-form-grid">

              <div>
                <label>Exam Name</label>
                <input
                  type="text"
                  name="examName"
                  placeholder="Example: Semester Exam"
                  value={formData.examName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <label>Subject</label>
                <input
                  type="text"
                  name="subject"
                  placeholder="Example: Java"
                  value={formData.subject}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <label>Exam Date</label>
                <input
                  type="date"
                  name="examDate"
                  min={!editingId ? getTodayDate() : undefined}
                  value={formData.examDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <label>Description</label>
                <input
                  type="text"
                  name="description"
                  placeholder="Optional details"
                  value={formData.description}
                  onChange={handleChange}
                />
              </div>

            </div>

            <div className="exam-form-actions">
              <button
                type="submit"
                className="add-task-btn"
              >
                {editingId ? "Update Exam" : "Save Exam"}
              </button>

              <button
                type="button"
                className="cancel-btn"
                onClick={handleCancel}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* LOADING */}
      {loading ? (
        <div className="exam-empty-state">
          Loading exams...
        </div>
      ) : (
        <>
          {/* UPCOMING EXAMS */}
          <section className="exam-list-section">
            <h2>Upcoming Exams</h2>

            {upcomingExams.length === 0 ? (
              <div className="exam-empty-state">
                <span>📅</span>
                <h3>No Upcoming Exams</h3>
                <p>
                  Add an exam with today's or a future date
                  to see it here.
                </p>
              </div>
            ) : (
              <div className="exam-grid">
                {upcomingExams.map((exam) =>
                  renderExamCard(exam, false)
                )}
              </div>
            )}
          </section>

          {/* EXAM HISTORY */}
          <section className="exam-list-section completed-section">
            <div className="exam-history-header">
              <div>
                <h2>Exam History</h2>
                <p>View your previously scheduled exams</p>
              </div>

              <span className="exam-history-count">
                {completedExams.length} Exams
              </span>
            </div>

            {completedExams.length === 0 ? (
              <div className="exam-empty-state">
                <span>📖</span>
                <h3>No Exam History Yet</h3>
                <p>
                  Exams with past dates will appear here.
                </p>
              </div>
            ) : (
              <div className="exam-grid">
                {completedExams.map((exam) =>
                  renderExamCard(exam, true)
                )}
              </div>
            )}
          </section>
        </>
      )}

    </main>
  );
}

export default ExamCountdown;

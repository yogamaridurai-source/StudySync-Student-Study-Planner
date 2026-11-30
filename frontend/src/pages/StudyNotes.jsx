import { useEffect, useState } from "react";

const API_URL = "https://studysync-backend-mtgo.onrender.com/api/notes";

const getAuthHeaders = (includeContentType = false) => {
  const token = localStorage.getItem("studysyncToken");

  return {
    ...(includeContentType && {
      "Content-Type": "application/json",
    }),
    Authorization: `Bearer ${token}`,
  };
};

function StudyNotes() {
  const [notes, setNotes] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    subject: "",
    content: "",
  });

  // Fetch only the logged-in user's notes
  const fetchNotes = async () => {
    try {
      const response = await fetch(API_URL, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error("Unable to fetch notes. Please login again.");
      }

      const data = await response.json();
      setNotes(Array.isArray(data) ? data : data.notes || []);
    } catch (error) {
      console.error("Error fetching notes:", error);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  // Handle input
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Add or update note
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
        throw new Error(errorData.message || "Unable to save note");
      }

      setFormData({
        title: "",
        subject: "",
        content: "",
      });

      setEditingId(null);
      setShowForm(false);
      await fetchNotes();
    } catch (error) {
      alert(error.message);
    }
  };

  // Edit note
  const handleEdit = (note) => {
    setFormData({
      title: note.title,
      subject: note.subject,
      content: note.content,
    });

    setEditingId(note._id);
    setShowForm(true);
  };

  // Delete note
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this note?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error("Unable to delete note");
      }

      await fetchNotes();
    } catch (error) {
      alert(error.message);
    }
  };

  // Search notes
  const filteredNotes = notes.filter((note) => {
    const searchText = search.toLowerCase();

    return (
      (note.title || "").toLowerCase().includes(searchText) ||
      (note.subject || "").toLowerCase().includes(searchText) ||
      (note.content || "").toLowerCase().includes(searchText)
    );
  });

  return (
    <main className="main-content notes-page">
      <div className="page-header">
        <div>
          <h1>My Study Notes</h1>
          <p>Organize your knowledge. Learn smarter.</p>
        </div>

        <button
          className="add-task-btn"
          onClick={() => {
            setFormData({
              title: "",
              subject: "",
              content: "",
            });
            setEditingId(null);
            setShowForm(!showForm);
          }}
        >
          + Create Note
        </button>
      </div>

      <div className="notes-stats">
        <div className="notes-stat-card">
          <span>Total Notes</span>
          <h2>{notes.length}</h2>
        </div>

        <div className="notes-stat-card">
          <span>Subjects Covered</span>
          <h2>
            {new Set(
              notes.map((note) => (note.subject || "").toLowerCase())
            ).size}
          </h2>
        </div>
      </div>

      {showForm && (
        <div className="note-form-card">
          <h2>{editingId ? "Edit Note" : "Create New Note"}</h2>

          <form onSubmit={handleSubmit}>
            <div className="note-form-grid">
              <div>
                <label>Note Title</label>
                <input
                  type="text"
                  name="title"
                  placeholder="Enter note title"
                  value={formData.title}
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
            </div>

            <div className="note-content-field">
              <label>Note Content</label>
              <textarea
                name="content"
                placeholder="Write your study notes here..."
                value={formData.content}
                onChange={handleChange}
                rows="7"
                required
              />
            </div>

            <div className="note-form-actions">
              <button type="submit" className="add-task-btn">
                {editingId ? "Update Note" : "Save Note"}
              </button>

              <button
                type="button"
                className="cancel-btn"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setFormData({
                    title: "",
                    subject: "",
                    content: "",
                  });
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="notes-search">
        <input
          type="text"
          placeholder="Search by title, subject or content..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <section className="notes-list-section">
        <h2>All Notes</h2>

        {filteredNotes.length === 0 ? (
          <p className="empty-notes">
            {search
              ? "No matching notes found."
              : "No notes yet. Create your first study note!"}
          </p>
        ) : (
          <div className="notes-grid">
            {filteredNotes.map((note) => (
              <div className="note-card" key={note._id}>
                <div className="note-card-header">
                  <span className="note-icon">📝</span>
                  <span className="note-subject">{note.subject}</span>
                </div>

                <h3>{note.title}</h3>

                <p className="note-content">{note.content}</p>

                <small>
                  Updated:{" "}
                  {note.updatedAt
                    ? new Date(note.updatedAt).toLocaleDateString("en-IN")
                    : "Recently"}
                </small>

                <div className="note-actions">
                  <button onClick={() => handleEdit(note)}>Edit</button>

                  <button onClick={() => handleDelete(note._id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default StudyNotes;
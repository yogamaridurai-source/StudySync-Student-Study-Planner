
import { useEffect, useState } from "react";
import "../App.css";

const API = "https://studysync-backend-mtgo.onrender.com/api/materials";

function getToken() {
  return localStorage.getItem("studysyncToken");
}

async function authFetch(url, options = {}) {
  const token = getToken();

  return fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });
}

function StudyMaterials() {
  const [materials, setMaterials] = useState([]);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [filterSubject, setFilterSubject] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchMaterials = async () => {
    try {
      setError("");

      const response = await authFetch(API);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load materials");
      }

      setMaterials(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, []);

  const resetForm = () => {
    setTitle("");
    setSubject("");
    setDescription("");
    setFile(null);
    setEditingId(null);

    const fileInput = document.getElementById("material-file");
    if (fileInput) fileInput.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim() || !subject.trim()) {
      setError("Please enter title and subject.");
      return;
    }

    if (!editingId && !file) {
      setError("Please select a file to upload.");
      return;
    }

    try {
      setError("");

      let response;

      if (editingId) {
        response = await authFetch(`${API}/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            subject: subject.trim(),
            description: description.trim(),
          }),
        });
      } else {
        const formData = new FormData();
        formData.append("title", title.trim());
        formData.append("subject", subject.trim());
        formData.append("description", description.trim());
        formData.append("file", file);

        response = await authFetch(API, {
          method: "POST",
          body: formData,
        });
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save material");
      }

      resetForm();
      await fetchMaterials();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (material) => {
    setEditingId(material._id);
    setTitle(material.title);
    setSubject(material.subject);
    setDescription(material.description || "");
    setFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this material?")) {
      return;
    }

    try {
      setError("");

      const response = await authFetch(`${API}/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete material");
      }

      setMaterials((previous) =>
        previous.filter((item) => item._id !== id)
      );

      if (editingId === id) resetForm();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFileAccess = async (material, action) => {
    let newTab = null;

    try {
      setError("");

      if (action === "view") {
        newTab = window.open("about:blank", "_blank");
      }

      const response = await authFetch(
        `${API}/file/${material._id}`
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Unable to access file");
      }

      const blob = await response.blob();
      const fileUrl = URL.createObjectURL(blob);

      if (action === "view") {
        if (newTab) {
          newTab.location.href = fileUrl;
        } else {
          window.location.href = fileUrl;
        }
      } else {
        const link = document.createElement("a");
        link.href = fileUrl;
        link.download = material.fileName || "study-material";
        document.body.appendChild(link);
        link.click();
        link.remove();
      }

      setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);
    } catch (err) {
      if (newTab) newTab.close();
      setError(err.message);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return "0 KB";

    return bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getFileIcon = (type) => {
    if (type === ".pdf") return "📕";
    if ([".jpg", ".jpeg", ".png", ".webp"].includes(type)) return "🖼️";
    if ([".doc", ".docx"].includes(type)) return "📘";
    if ([".ppt", ".pptx"].includes(type)) return "📊";
    return "📄";
  };

  const subjects = [
    "All",
    ...new Set(materials.map((item) => item.subject)),
  ];

  const filteredMaterials = materials.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.subject.toLowerCase().includes(search.toLowerCase());

    const matchesSubject =
      filterSubject === "All" || item.subject === filterSubject;

    return matchesSearch && matchesSubject;
  });

  const uniqueSubjects = new Set(materials.map((item) => item.subject));

  return (
    <div className="materials-page">
      <div className="materials-heading">
        <div>
          <h1>Study Materials</h1>
          <p>Upload, organize and access your study resources.</p>
        </div>
        <div className="materials-total">
          📚 {materials.length} Materials
        </div>
      </div>

      {error && <div className="materials-error">{error}</div>}

      <div className="materials-stats">
        <div className="materials-stat">
          <span>Total Materials</span>
          <strong>{materials.length}</strong>
        </div>
        <div className="materials-stat">
          <span>Total Subjects</span>
          <strong>{uniqueSubjects.size}</strong>
        </div>
        <div className="materials-stat">
          <span>PDF Files</span>
          <strong>
            {materials.filter((item) => item.fileType === ".pdf").length}
          </strong>
        </div>
      </div>

      <div className="materials-form-card">
        <h2>{editingId ? "Edit Material Details" : "Upload New Material"}</h2>

        <form className="materials-form" onSubmit={handleSubmit}>
          <div className="materials-field">
            <label>Material Title</label>
            <input
              type="text"
              placeholder="Example: JavaScript Unit 1 Notes"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="materials-field">
            <label>Subject</label>
            <input
              type="text"
              placeholder="Example: JavaScript"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />
          </div>

          <div className="materials-field materials-description">
            <label>Description</label>
            <textarea
              placeholder="Enter material description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows="3"
            />
          </div>

          {!editingId && (
            <div className="materials-field materials-file-field">
              <label>Select File</label>
              <input
                id="material-file"
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.ppt,.pptx,.txt"
                onChange={(e) => setFile(e.target.files[0] || null)}
                required
              />
              <small>PDF, Images, Word, PowerPoint, TXT – Maximum 10 MB</small>
              {file && <small>Selected: {file.name}</small>}
            </div>
          )}

          {editingId && (
            <p className="materials-edit-note">
              Editing details only. The existing uploaded file will remain unchanged.
            </p>
          )}

          <div className="materials-form-actions">
            <button type="submit" className="materials-primary-btn">
              {editingId ? "Update Material" : "Upload Material"}
            </button>

            {editingId && (
              <button
                type="button"
                className="materials-cancel-btn"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="materials-library-heading">
        <div>
          <h2>My Library</h2>
          <p>Find your uploaded study materials.</p>
        </div>
      </div>

      <div className="materials-filters">
        <input
          type="search"
          placeholder="Search by title or subject..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
        >
          {subjects.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="materials-empty">Loading materials...</p>
      ) : filteredMaterials.length === 0 ? (
        <div className="materials-empty">
          <h3>No materials found</h3>
          <p>Upload your first study material to get started.</p>
        </div>
      ) : (
        <div className="materials-grid">
          {filteredMaterials.map((material) => (
            <div className="material-card" key={material._id}>
              <div className="material-card-top">
                <span className="material-file-icon">
                  {getFileIcon(material.fileType)}
                </span>
                <span className="material-file-type">
                  {material.fileType.replace(".", "").toUpperCase()}
                </span>
              </div>

              <h3>{material.title}</h3>
              <span className="material-subject">{material.subject}</span>

              <p className="material-description">
                {material.description || "No description provided."}
              </p>

              <div className="material-file-info">
                <span>{material.fileName}</span>
                <span>{formatSize(material.fileSize)}</span>
              </div>

              <div className="material-actions">
                <button
                  type="button"
                  className="material-view-btn"
                  onClick={() => handleFileAccess(material, "view")}
                >
                  View
                </button>

                <button
                  type="button"
                  className="material-download-btn"
                  onClick={() => handleFileAccess(material, "download")}
                >
                  Download
                </button>

                <button
                  type="button"
                  onClick={() => handleEdit(material)}
                >
                  Edit
                </button>

                <button
                  type="button"
                  className="material-delete-btn"
                  onClick={() => handleDelete(material._id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default StudyMaterials;

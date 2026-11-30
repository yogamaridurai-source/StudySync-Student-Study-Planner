
import { useEffect, useState } from "react";

function Settings() {
  const API = "https://studysync-backend-mtgo.onrender.com/api/profile";

  const [profile, setProfile] = useState({
    fullName: "",
    email: "",
    course: "",
    college: "",
    dailyStudyGoal: 3,
    theme: "light",
    notificationsEnabled: true,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("studysyncToken")}`,
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await fetch(API, {
        headers: authHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load profile");
      }

      setProfile({
        fullName: data.fullName || "",
        email: data.email || "",
        course: data.course || "",
        college: data.college || "",
        dailyStudyGoal: data.dailyStudyGoal ?? 3,
        theme: data.theme || "light",
        notificationsEnabled: data.notificationsEnabled ?? true,
      });
    } catch (err) {
      setError(err.message || "Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setProfile((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(API, {
        method: "PUT",
        headers: {
          ...authHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: profile.fullName,
          course: profile.course,
          college: profile.college,
          dailyStudyGoal: Number(profile.dailyStudyGoal),
          theme: profile.theme,
          notificationsEnabled: profile.notificationsEnabled,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save settings");
      }

      setProfile({
        fullName: data.fullName || "",
        email: data.email || "",
        course: data.course || "",
        college: data.college || "",
        dailyStudyGoal: data.dailyStudyGoal ?? 3,
        theme: data.theme || "light",
        notificationsEnabled: data.notificationsEnabled ?? true,
      });

      setMessage("Settings saved successfully!");
    } catch (err) {
      setError(err.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="settings-page">Loading profile...</div>;
  }

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <div>
          <h1>Settings & Profile</h1>
          <p>Manage your personal details and study preferences.</p>
        </div>
      </div>

      <form className="settings-form" onSubmit={handleSubmit}>
        <section className="settings-section">
          <h2>Personal Information</h2>
          <p>Update your profile details.</p>

          <div className="settings-grid">
            <div className="settings-field">
              <label>Full Name</label>
              <input
                type="text"
                name="fullName"
                value={profile.fullName}
                onChange={handleChange}
                placeholder="Enter your name"
              />
            </div>

            <div className="settings-field">
              <label>Email Address</label>
              <input
                type="email"
                name="email"
                value={profile.email}
                readOnly
              />
              <small>Email is managed by your login account.</small>
            </div>

            <div className="settings-field">
              <label>Course</label>
              <input
                type="text"
                name="course"
                value={profile.course}
                onChange={handleChange}
                placeholder="Example: B.E CSE"
              />
            </div>

            <div className="settings-field">
              <label>College</label>
              <input
                type="text"
                name="college"
                value={profile.college}
                onChange={handleChange}
                placeholder="Enter your college"
              />
            </div>
          </div>
        </section>

        <section className="settings-section">
          <h2>Study Preferences</h2>
          <p>Set your daily study target.</p>

          <div className="settings-field">
            <label>Daily Study Goal (Hours)</label>
            <input
              type="number"
              name="dailyStudyGoal"
              min="1"
              max="24"
              value={profile.dailyStudyGoal}
              onChange={handleChange}
              required
            />
          </div>
        </section>

        <section className="settings-section">
          <h2>Appearance</h2>
          <p>Choose how StudySync looks on your device.</p>

          <div className="settings-field">
            <label htmlFor="theme">Application Theme</label>

            <select
              id="theme"
              name="theme"
              value={profile.theme}
              onChange={handleChange}
            >
              <option value="light">☀️ Light Mode</option>
              <option value="dark">🌙 Dark Mode</option>
              <option value="system">💻 System Default</option>
            </select>

            <small>
              System Default automatically follows your device appearance.
            </small>
          </div>
        </section>

        <section className="settings-section">
          <h2>Notifications</h2>
          <p>Manage your notification preference.</p>

          <label className="settings-toggle">
            <input
              type="checkbox"
              name="notificationsEnabled"
              checked={profile.notificationsEnabled}
              onChange={handleChange}
            />
            <span>Enable Notifications</span>
          </label>
        </section>

        {message && (
          <div className="settings-success">{message}</div>
        )}

        {error && (
          <div className="settings-error">{error}</div>
        )}

        <button
          type="submit"
          className="settings-save-btn"
          disabled={saving}
        >
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </form>
    </div>
  );
}

export default Settings;

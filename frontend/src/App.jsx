
import { useState, useEffect } from "react";

import Sidebar from "./components/Sidebar";

import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import StudySchedule from "./pages/StudySchedule";
import ExamCountdown from "./pages/ExamCountdown";
import FocusTimer from "./pages/FocusTimer";
import StudyNotes from "./pages/StudyNotes";
import ProgressAnalytics from "./pages/ProgressAnalytics";
import SmartReminders from "./pages/SmartReminders";
import StreakRewards from "./pages/StreakRewards";
import Notifications from "./pages/Notifications";
import Goals from "./pages/Goals";
import QuizFlashcards from "./pages/QuizFlashcards";
import HabitTracker from "./pages/HabitTracker";
import StudyMaterials from "./pages/StudyMaterials";
import Settings from "./pages/Settings";
import Auth from "./pages/Auth";

import {
  LogOut,
  X,
  AlertCircle,
} from "lucide-react";

import "./App.css";

function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [theme, setTheme] = useState("light");
  const [showAuth, setShowAuth] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Load logged-in user's theme
  useEffect(() => {
    if (!user) {
      setTheme("light");
      document.body.classList.remove("dark-theme");
      return;
    }

    const fetchTheme = async () => {
      try {
        const response = await fetch(
          "https://studysync-backend-mtgo.onrender.com/api/profile",
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem(
                "studysyncToken"
              )}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load theme");
        }

        setTheme(data.theme || "light");
      } catch (error) {
        console.error("Theme loading error:", error);
        setTheme("light");
      }
    };

    fetchTheme();
  }, [user, activePage]);

  // Apply theme
  useEffect(() => {
    const applyTheme = () => {
      const isDark =
        theme === "dark" ||
        (theme === "system" &&
          window.matchMedia("(prefers-color-scheme: dark)").matches);

      document.body.classList.toggle("dark-theme", isDark);
    };

    applyTheme();

    const mediaQuery = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    if (theme === "system") {
      mediaQuery.addEventListener("change", applyTheme);
    }

    return () => {
      mediaQuery.removeEventListener("change", applyTheme);
    };
  }, [theme]);

  // Check existing login session
  useEffect(() => {
    const checkLogin = async () => {
      const token = localStorage.getItem("studysyncToken");

      if (!token) {
        setCheckingAuth(false);
        return;
      }

      try {
        const response = await fetch(
          "https://studysync-backend-mtgo.onrender.com/api/auth/me",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error("Session expired");
        }

        setUser(data.user);

        localStorage.setItem(
          "studysyncUser",
          JSON.stringify(data.user)
        );
      } catch (error) {
        localStorage.removeItem("studysyncToken");
        localStorage.removeItem("studysyncUser");

        setUser(null);
        setTheme("light");
      } finally {
        setCheckingAuth(false);
      }
    };

    checkLogin();
  }, []);

  // Successful login or registration
  const handleAuthenticated = (authenticatedUser) => {
    setUser(authenticatedUser);
    setShowAuth(false);
    setShowLogoutModal(false);
    setActivePage("dashboard");
  };

  // Open login page
  const handleLoginRequest = () => {
    setShowAuth(true);
  };

  // Return to public dashboard
  const handleBackToDashboard = () => {
    setShowAuth(false);
    setActivePage("dashboard");
  };

  // Confirm logout
  const handleLogout = () => {
    localStorage.removeItem("studysyncToken");
    localStorage.removeItem("studysyncUser");

    setUser(null);
    setTheme("light");
    setActivePage("dashboard");
    setShowAuth(false);
    setShowLogoutModal(false);

    document.body.classList.remove("dark-theme");
  };

  if (checkingAuth) {
    return (
      <div className="auth-page">
        Checking your account...
      </div>
    );
  }

  // Login page
  if (!user && showAuth) {
    return (
      <div>
        <button
          type="button"
          className="back-dashboard-button"
          onClick={handleBackToDashboard}
        >
          ← Back to Dashboard
        </button>

        <Auth onAuthenticated={handleAuthenticated} />
      </div>
    );
  }

  // Public dashboard
  if (!user) {
    return (
      <div className="app-layout public-app-layout">
        <Sidebar
          activePage={activePage}
          setActivePage={setActivePage}
          isAuthenticated={false}
          onLoginRequest={handleLoginRequest}
        />

        <main className="app-main-content">
          <Dashboard
            isAuthenticated={false}
            onLoginRequest={handleLoginRequest}
          />
        </main>
      </div>
    );
  }

  // Logged-in application
  return (
    <div className="app-layout">

      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
      />

      <main className="app-main-content">

        <div className="app-user-bar">
          <span>
            Welcome, {user.fullName || user.name || user.email}!
          </span>

          <button
            type="button"
            onClick={() => setShowLogoutModal(true)}
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>

        {activePage === "dashboard" && (
          <Dashboard
            isAuthenticated={true}
            onLoginRequest={handleLoginRequest}
          />
        )}

        {activePage === "tasks" && <Tasks />}
        {activePage === "schedule" && <StudySchedule />}
        {activePage === "exams" && <ExamCountdown />}
        {activePage === "focus" && <FocusTimer />}
        {activePage === "notes" && <StudyNotes />}
        {activePage === "analytics" && <ProgressAnalytics />}
        {activePage === "reminders" && <SmartReminders />}
        {activePage === "streaks" && <StreakRewards />}
        {activePage === "notifications" && <Notifications />}
        {activePage === "goals" && <Goals />}
        {activePage === "quizflashcards" && <QuizFlashcards />}
        {activePage === "habits" && <HabitTracker />}
        {activePage === "materials" && <StudyMaterials />}
        {activePage === "settings" && <Settings />}

      </main>

      {/* LOGOUT CONFIRMATION MODAL */}
      {showLogoutModal && (
        <div
          className="logout-modal-overlay"
          onClick={() => setShowLogoutModal(false)}
        >
          <div
            className="logout-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="logout-modal-close"
              onClick={() => setShowLogoutModal(false)}
              aria-label="Close"
            >
              <X size={19} />
            </button>

            <div className="logout-modal-icon">
              <LogOut size={27} />
            </div>

            <h2 id="logout-title">Confirm Logout</h2>

            <p>
              Are you sure you want to logout?
            </p>

            <small>
              You will need to sign in again to access your
              personal study dashboard and saved data.
            </small>

            <div className="logout-modal-actions">
              <button
                type="button"
                className="logout-cancel-button"
                onClick={() => setShowLogoutModal(false)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="logout-confirm-button"
                onClick={handleLogout}
              >
                <LogOut size={16} />
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;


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

import "./App.css";

function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [theme, setTheme] = useState("light");
  const [showAuth, setShowAuth] = useState(false);

  // Load logged-in user's theme from MongoDB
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

  // Apply theme throughout application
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

  // Handle successful login or registration
  const handleAuthenticated = (authenticatedUser) => {
    setUser(authenticatedUser);
    setShowAuth(false);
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

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("studysyncToken");
    localStorage.removeItem("studysyncUser");

    setUser(null);
    setTheme("light");
    setActivePage("dashboard");
    setShowAuth(false);

    document.body.classList.remove("dark-theme");
  };

  if (checkingAuth) {
    return (
      <div className="auth-page">
        Checking your account...
      </div>
    );
  }

  // Show login/register page when requested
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

  // PUBLIC DASHBOARD - No login required to view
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
  // LOGGED-IN USER APPLICATION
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

          <button onClick={handleLogout}>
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
    </div>
  );
}

export default App;

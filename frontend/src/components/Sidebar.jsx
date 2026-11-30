
import { useEffect, useState } from "react";

import {
  LayoutDashboard,
  ListTodo,
  CalendarDays,
  GraduationCap,
  Timer,
  NotebookPen,
  ChartNoAxesCombined,
  BellRing,
  Flame,
  Bell,
  Target,
  Brain,
  Activity,
  BookOpen,
  Settings,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
  LogOut,
} from "lucide-react";

const NOTIFICATION_API = "https://studysync-backend-mtgo.onrender.com/api/notifications";

function getUserDetails() {
  try {
    const storedUser = localStorage.getItem("studysyncUser");
    const user = storedUser ? JSON.parse(storedUser) : {};

    const email =
      user.email ||
      localStorage.getItem("studysyncEmail") ||
      "";

    const name =
      user.fullName ||
      user.name ||
      user.username ||
      user.displayName ||
      (email ? email.split("@")[0] : "Student");

    return {
      name: String(name).replace(/[._-]+/g, " "),
      email,
    };
  } catch {
    return {
      name: "Student",
      email: "",
    };
  }
}

const menuGroups = [
  {
    title: "OVERVIEW",
    items: [
      {
        id: "dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
      },
      {
        id: "analytics",
        label: "Progress Analytics",
        icon: ChartNoAxesCombined,
      },
    ],
  },
  {
    title: "STUDY MANAGEMENT",
    items: [
      {
        id: "tasks",
        label: "My Tasks",
        icon: ListTodo,
      },
      {
        id: "schedule",
        label: "Study Schedule",
        icon: CalendarDays,
      },
      {
        id: "exams",
        label: "Exams",
        icon: GraduationCap,
      },
      {
        id: "notes",
        label: "My Notes",
        icon: NotebookPen,
      },
      {
        id: "materials",
        label: "Study Materials",
        icon: BookOpen,
      },
    ],
  },
  {
    title: "PRODUCTIVITY",
    items: [
      {
        id: "focus",
        label: "Focus Timer",
        icon: Timer,
      },
      {
        id: "reminders",
        label: "Smart Reminders",
        icon: BellRing,
      },
      {
        id: "goals",
        label: "Daily Goals",
        icon: Target,
      },
      {
        id: "habits",
        label: "Habit Tracker",
        icon: Activity,
      },
    ],
  },
  {
    title: "LEARNING",
    items: [
      {
        id: "quizflashcards",
        label: "Quiz & Flashcards",
        icon: Brain,
      },
    ],
  },
  {
    title: "PERSONAL",
    items: [
      {
        id: "streaks",
        label: "Study Streak & Rewards",
        icon: Flame,
      },
      {
        id: "notifications",
        label: "Notifications",
        icon: Bell,
      },
      {
        id: "settings",
        label: "Settings & Profile",
        icon: Settings,
      },
    ],
  },
];

function Sidebar({ activePage, setActivePage }) {
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(getUserDetails);
  const [unreadCount, setUnreadCount] = useState(0);

  // LOAD LOGGED-IN USER DETAILS
  useEffect(() => {
    const updateUser = () => {
      setUser(getUserDetails());
    };

    window.addEventListener("storage", updateUser);

    return () => {
      window.removeEventListener("storage", updateUser);
    };
  }, []);

  // FETCH UNREAD NOTIFICATIONS
  useEffect(() => {
    const fetchUnreadNotifications = async () => {
      try {
        const token = localStorage.getItem("studysyncToken");

        if (!token) return;

        const response = await fetch(NOTIFICATION_API, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) return;

        const data = await response.json();

        const notifications = Array.isArray(data)
          ? data
          : data.notifications || [];

        const unread = notifications.filter(
          (notification) => !notification.read
        ).length;

        setUnreadCount(unread);
      } catch (error) {
        console.error("Notification badge error:", error);
      }
    };

    fetchUnreadNotifications();
  }, [activePage]);

  // USER AVATAR INITIALS
  const initials = user.name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("") || "S";

  return (
    <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""}`}>

      {/* BRAND HEADER */}
      <div className="sidebar-brand-row">

        <div className="brand">
          <span className="brand-icon">
            <Sparkles size={22} strokeWidth={2.3} />
          </span>

          {!collapsed && (
            <div className="brand-text">
              <strong>StudySync</strong>
              <small>Your Smart Study Space</small>
            </div>
          )}
        </div>

        <button
          type="button"
          className="sidebar-collapse-btn"
          onClick={() => setCollapsed((prev) => !prev)}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen size={19} />
          ) : (
            <PanelLeftClose size={19} />
          )}
        </button>

      </div>

      {/* NAVIGATION */}
      <nav className="sidebar-nav">

        {menuGroups.map((group) => (
          <div className="sidebar-menu-group" key={group.title}>

            {!collapsed && (
              <p className="menu-title">
                {group.title}
              </p>
            )}

            {collapsed && (
              <div className="collapsed-group-divider" />
            )}

            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  title={collapsed ? item.label : ""}
                  className={`nav-item ${
                    isActive ? "active" : ""
                  }`}
                  onClick={() => setActivePage(item.id)}
                >

                  <span className="nav-icon-wrapper">
                    <Icon
                      className="nav-icon"
                      size={19}
                      strokeWidth={1.9}
                    />
                  </span>

                  {!collapsed && (
                    <span className="nav-label">
                      {item.label}
                    </span>
                  )}

                  {item.id === "notifications" && unreadCount > 0 && (
                    <span className="notification-badge">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}

                  {isActive && !collapsed && (
                    <ChevronRight
                      className="nav-chevron"
                      size={15}
                    />
                  )}

                </button>
              );
            })}

          </div>
        ))}

      </nav>

      {/* SIDEBAR FOOTER */}
      <div className="sidebar-bottom">

        <button
          type="button"
          className="student-card"
          title="Open Settings & Profile"
          onClick={() => setActivePage("settings")}
        >

          <div className="avatar">
            {initials}
            <span className="online-indicator" />
          </div>

          {!collapsed && (
            <>
              <div className="student-info">
                <strong>{user.name}</strong>
                <small>{user.email || "Study smarter ✨"}</small>
              </div>

              <Settings
                className="student-settings-icon"
                size={17}
              />
            </>
          )}

        </button>

      </div>

    </aside>
  );
}

export default Sidebar;

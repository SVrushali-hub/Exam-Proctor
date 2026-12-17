
import { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import "../styles/dashboard.css";

const DashboardLayout = ({ title, children }) => {
  const location = useLocation();

const [sidebarPath, setSidebarPath] = useState(null);

const sidebarOpen = sidebarPath === location.pathname;

const setSidebarOpen = (open) => {
  setSidebarPath(open ? location.pathname : null);
};

const role = localStorage.getItem("role");

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
  setSidebarPath(null);
}
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div className="dashboard-container">

      {/* MOBILE SIDEBAR OVERLAY */}
      {sidebarOpen && (
        <div
          className="dashboard-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* SIDEBAR */}
      <aside
        id="dashboard-sidebar"
        className={`dashboard-sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >
        <div className="dashboard-sidebar-heading">
          <div className="dashboard-logo">
            ML Proctor
          </div>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            &times;
          </button>
        </div>

        <nav
          className="dashboard-nav"
          aria-label="Dashboard navigation"
        >
          <NavLink
            to={
              role === "student"
                ? "/studentdashboard"
                : "/teacherdashboard"
            }
            onClick={() => setSidebarOpen(false)}
          >
            Classes
          </NavLink>

          {role === "student" && (
            <NavLink
              to="/student/results"
              onClick={() => setSidebarOpen(false)}
            >
              Results
            </NavLink>
          )}

          <NavLink
            to="/profile"
            onClick={() => setSidebarOpen(false)}
          >
            Profile
          </NavLink>
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="dashboard-main">

        <header className="dashboard-header">
          <button
            type="button"
            className="dashboard-menu-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle navigation"
            aria-expanded={sidebarOpen}
            aria-controls="dashboard-sidebar"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <h1>{title}</h1>
        </header>

        <section className="dashboard-content">
          {children}
        </section>

      </main>
    </div>
  );
};

export default DashboardLayout;

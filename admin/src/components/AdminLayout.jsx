import { NavLink, Outlet, useNavigate } from "react-router-dom";
import axios from "axios";
import "./AdminLayout.css";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export default function AdminLayout() {
  const navigate = useNavigate();

  // ================= ADMIN INFORMATION =================

  let user = null;

  try {
    user = JSON.parse(
      localStorage.getItem("adminUser") || "null"
    );
  } catch {
    user = null;
  }

  // ================= ADMIN LOGOUT =================

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem("adminToken");

      if (token && API_BASE) {
        await axios.post(
          `${API_BASE}/api/admin/logout`,
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            timeout: 15000,
          }
        );
      }
    } catch (err) {
      console.error(
        "Admin logout error:",
        err.response?.data || err.message
      );
    } finally {
      // Clear complete admin session
      localStorage.removeItem("adminToken");
      localStorage.removeItem("adminUser");
      localStorage.removeItem("adminRole");

      navigate("/admin/login", { replace: true });
    }
  };

  // ================= NAVIGATION LINK =================

  const linkClass = ({ isActive }) =>
    isActive
      ? "admin-link active"
      : "admin-link";

  return (
    <div className="admin-layout">

      {/* SIDEBAR */}

      <aside className="admin-sidebar">

        <div>
          <h2 className="admin-logo">
            Gronxtiy Admin
          </h2>

          <p className="admin-user-name">
            {user?.name || "Admin"}
          </p>

          <nav className="admin-nav">

            <NavLink
              to="/admin/dashboard"
              className={linkClass}
            >
              Dashboard
            </NavLink>

            <NavLink
              to="/admin/students"
              className={linkClass}
            >
              Students
            </NavLink>

            <NavLink
              to="/admin/recruiters"
              className={linkClass}
            >
              Recruiters
            </NavLink>

            <NavLink
              to="/admin/courses"
              className={linkClass}
            >
              Courses
            </NavLink>

            <NavLink
              to="/admin/seecourses"
              className={linkClass}
            >
              See Courses
            </NavLink>

            <NavLink
              to="/admin/jobs"
              className={linkClass}
            >
              Jobs
            </NavLink>

            <NavLink
              to="/admin/support-requests"
              className={linkClass}
            >
              Help Requests
            </NavLink>

            <NavLink
              to="/admin/user-reports"
              className={linkClass}
            >
              User Reports
            </NavLink>

            <NavLink
              to="/admin/account-deletion-requests"
              className={linkClass}
            >
              Account Deletion Requests
            </NavLink>

          </nav>
        </div>

        {/* LOGOUT */}

        <button
          className="logout-btn"
          onClick={handleLogout}
        >
          Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}

      <main className="admin-content">
        <Outlet />
      </main>

    </div>
  );
}
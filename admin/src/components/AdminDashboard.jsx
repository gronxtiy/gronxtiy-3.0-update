import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  // ================= CLEAR ADMIN SESSION =================

  const clearAdminSession = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
    localStorage.removeItem("adminRole");
  };

  // ================= FETCH DASHBOARD =================

  useEffect(() => {
    let active = true;

    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("adminToken");

        if (!token) {
          navigate("/admin/login", { replace: true });
          return;
        }

        if (!API_BASE) {
          throw new Error("API URL is not configured");
        }

        const res = await axios.get(
          `${API_BASE}/api/admin/dashboard`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            timeout: 30000,
          }
        );

        const adminData = res.data?.admin;

        if (
          !adminData ||
          adminData.role !== "admin" ||
          adminData.isVerified !== true
        ) {
          throw new Error("Unauthorized admin access");
        }

        if (active) {
          setAdmin(adminData);
          setMessage(res.data.message || "Admin dashboard access granted");
        }

      } catch (err) {
        console.error(
          "Dashboard error:",
          err.response?.data || err.message
        );

        if (
          err.response?.status === 401 ||
          err.response?.status === 403
        ) {
          clearAdminSession();
          navigate("/admin/login", { replace: true });
          return;
        }

        if (active) {
          setError(
            err.response?.data?.message ||
            err.message ||
            "Failed to load dashboard"
          );
        }

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => {
      active = false;
    };
  }, [navigate]);

  // ================= ADMIN LOGOUT =================

  const handleLogout = async () => {
    setLoggingOut(true);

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
        "Logout error:",
        err.response?.data || err.message
      );

    } finally {
      clearAdminSession();
      navigate("/admin/login", { replace: true });
    }
  };

  // ================= LOADING =================

  if (loading) {
    return (
      <div className="admin-dashboard-loading">
        Loading Admin Dashboard...
      </div>
    );
  }

  // ================= DASHBOARD UI =================

  return (
    <div className="admin-dashboard-container">

      <div className="admin-dashboard-card">

        <div className="admin-dashboard-icon">
          🛡️
        </div>

        <h1 className="admin-dashboard-heading">
          Admin Dashboard
        </h1>

        {message && (
          <p className="admin-dashboard-success">
            {message}
          </p>
        )}

        {error && (
          <p className="admin-dashboard-error">
            {error}
          </p>
        )}

        {admin ? (
          <>
            <div className="admin-dashboard-status">
              <span className="admin-dashboard-status-dot"></span>
              Admin Authenticated
            </div>

            <div className="admin-dashboard-info">

              <p>
                <strong>Admin ID:</strong>
                <span>{admin._id}</span>
              </p>

              <p>
                <strong>Name:</strong>
                <span>{admin.name}</span>
              </p>

              <p>
                <strong>Email:</strong>
                <span>{admin.email}</span>
              </p>

              <p>
                <strong>Role:</strong>
                <span>{admin.role}</span>
              </p>

              <p>
                <strong>Verified:</strong>
                <span>
                  {admin.isVerified ? "Yes" : "No"}
                </span>
              </p>

              <p>
                <strong>Created At:</strong>
                <span>
                  {admin.createdAt
                    ? new Date(admin.createdAt).toLocaleString()
                    : "Not available"}
                </span>
              </p>

            </div>
          </>
        ) : (
          !error && (
            <p className="admin-dashboard-empty">
              No admin data found.
            </p>
          )
        )}

        {error && (
          <button
            className="admin-dashboard-retry"
            onClick={() => window.location.reload()}
          >
            Retry
          </button>
        )}

        <button
          className="admin-dashboard-logout"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? "Logging out..." : "Logout"}
        </button>

      </div>

    </div>
  );
}
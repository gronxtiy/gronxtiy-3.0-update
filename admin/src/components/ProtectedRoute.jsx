
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import axios from "axios";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const AdminProtectedRoute = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const checkAdminAuth = async () => {
      const token = localStorage.getItem("adminToken");

      if (!token) {
        localStorage.removeItem("adminUser");
        localStorage.removeItem("adminRole");

        if (active) {
          setAuthorized(false);
          setLoading(false);
        }
        return;
      }

      try {
        const res = await axios.get(
          `${API_BASE}/api/admin/dashboard`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            withCredentials: true,
            signal: controller.signal,
          }
        );

        if (!active) return;

        // Confirm the stored token did not change.
        if (localStorage.getItem("adminToken") !== token) {
          setAuthorized(false);
          return;
        }

        console.log("Admin authentication successful");

        setAuthorized(true);
      } catch (err) {
        if (!active || axios.isCancel(err)) return;

        console.error(
          "Admin auth error:",
          err.response?.data || err.message
        );

        if (
          err.response?.status === 401 ||
          err.response?.status === 403
        ) {
          localStorage.removeItem("adminToken");
          localStorage.removeItem("adminUser");
          localStorage.removeItem("adminRole");
        }

        setAuthorized(false);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    checkAdminAuth();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  if (loading) {
    return <p>Checking admin authentication...</p>;
  }

  if (!authorized || !localStorage.getItem("adminToken")) {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
};

export default AdminProtectedRoute;

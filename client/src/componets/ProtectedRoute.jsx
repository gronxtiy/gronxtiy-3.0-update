
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import axios from "axios";

const ProtectedRoute = ({ children, allowedRole }) => {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const verifyAuth = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        localStorage.removeItem("user");
        localStorage.removeItem("role");

        if (active) {
          setAuthorized(false);
          setLoading(false);
        }
        return;
      }

      try {
        const res = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/${allowedRole}/dashboard`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            withCredentials: true,
            signal: controller.signal,
          }
        );

        if (!active) return;

        // Check whether the token changed during verification
        if (localStorage.getItem("token") !== token) {
          setAuthorized(false);
          setLoading(false);
          return;
        }

        console.log("Dashboard auth success:", res.data);

        setAuthorized(true);
      } catch (err) {
        if (!active || axios.isCancel(err)) return;

        console.error(
          "Authentication error:",
          err.response?.data || err.message
        );

        // Clear credentials only when authentication is rejected
        if (
          err.response?.status === 401 ||
          err.response?.status === 403
        ) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          localStorage.removeItem("role");
        }

        setAuthorized(false);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    verifyAuth();

    return () => {
      active = false;
      controller.abort();
    };
  }, [allowedRole]);

  if (loading) {
    return <p>Checking authentication...</p>;
  }

  if (!authorized || !localStorage.getItem("token")) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;

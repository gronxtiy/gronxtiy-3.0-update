/*import { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import "./AdminLogin.css";

const API_BASE = import.meta.env.VITE_API_URL;

export default function AdminLogin() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const res = await axios.post(`${API_BASE}/api/admin/login`, form, {
        withCredentials: true,
      });

      localStorage.setItem("user", JSON.stringify(res.data.user));
      navigate("/admin/layout");
    } catch (err) {
      console.error("Login error:", err.response?.data || err.message);
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleLogin}>
        <h2>Admin Login</h2>

        <input
          type="email"
          name="email"
          placeholder="Enter email"
          value={form.email}
          onChange={handleChange}
        />

        <input
          type="password"
          name="password"
          placeholder="Enter password"
          value={form.password}
          onChange={handleChange}
        />

        <button type="submit" disabled={loading}>
          {loading ? "Please wait..." : "Login"}
        </button>

        {message && <p className="success">{message}</p>}
        {error && <p className="error">{error}</p>}

        <p>
          Don't have account? <Link to="/admin/register">Register</Link>
        </p>
      </form>
    </div>
  );
}*/ 
import React, { useState } from "react";
import axios from "axios";
import { Eye, EyeOff, ShieldCheck, LockKeyhole } from "lucide-react";
import "./AdminLogin.css";

const API = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ================= ADMIN LOGIN =================

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");

    if (!API) {
      setError("API URL is not configured.");
      return;
    }

    setLoading(true);

    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
    localStorage.removeItem("adminRole");

    try {
      const res = await axios.post(
        `${API}/api/admin/login`,
        {
          email: email.trim().toLowerCase(),
          password,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
          timeout: 30000,
        }
      );

      // Validate backend response
      if (
        !res.data?.token ||
        !res.data?.user ||
        res.data?.role !== "admin" ||
        res.data?.user?.role !== "admin"
      ) {
        throw new Error("Invalid admin login response");
      }

      // Save Admin session
      localStorage.setItem("adminToken", res.data.token);
      localStorage.setItem(
        "adminUser",
        JSON.stringify(res.data.user)
      );
      localStorage.setItem("adminRole", "admin");

      // Redirect to dashboard
      window.location.replace("/admin/dashboard");

    } catch (err) {
      console.error(
        "Admin login error:",
        err.response?.data || err.message
      );

      localStorage.removeItem("adminToken");
      localStorage.removeItem("adminUser");
      localStorage.removeItem("adminRole");

      setError(
        err.response?.data?.message ||
        err.message ||
        "Admin login failed"
      );

    } finally {
      setLoading(false);
    }
  };














  

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">

        <div className="admin-login-icon">
          <ShieldCheck size={36} />
        </div>

        <h2>Admin Login</h2>

        <p className="admin-login-subtitle">
          Sign in to manage Gronxtiy
        </p>

        {error && (
          <div className="admin-login-error">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>

          <label>Admin Email</label>

          <input
            type="email"
            placeholder="Enter admin email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
          />

          <label>Password</label>

          <div className="admin-password-wrapper">
            <LockKeyhole size={19} />

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              className="admin-password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={
                showPassword ? "Hide password" : "Show password"
              }
            >
              {showPassword ? (
                <EyeOff size={19} />
              ) : (
                <Eye size={19} />
              )}
            </button>
          </div>

          <button
            type="submit"
            className="admin-login-button"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Login"}
          </button>

        </form>

        <p className="admin-login-footer">
          Gronxtiy Admin Portal
        </p>

      </div>
    </div>
  );
}

export default AdminLogin;
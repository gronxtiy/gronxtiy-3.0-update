
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Building2,
  BriefcaseBusiness,
  TrendingUp,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import "./AdminDashboard.css";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const clearAdminSession = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
    localStorage.removeItem("adminRole");
  };

  const fetchDashboard = useCallback(async () => {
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

      const config = {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        timeout: 30000,
      };

      // Verify admin and fetch analytics together
      const [dashboardRes, analyticsRes] = await Promise.all([
        axios.get(`${API_BASE}/api/admin/dashboard`, config),
        axios.get(`${API_BASE}/api/admin/analytics`, config),
      ]);

      const adminData = dashboardRes.data?.admin;

      if (
        !adminData ||
        adminData.role !== "admin" ||
        adminData.isVerified !== true
      ) {
        throw new Error("Unauthorized admin access");
      }

      setAdmin(adminData);
      setAnalytics(analyticsRes.data);

    } catch (err) {
      console.error(
        "Admin dashboard error:",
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

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load dashboard"
      );

    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard, retry]);

  if (loading) {
    return (
      <div className="business-loading">
        <RefreshCw className="business-spin" size={25} />
        <p>Loading business analytics...</p>
      </div>
    );
  }

  if (error && !analytics) {
    return (
      <div className="business-error">
        <h2>Dashboard unavailable</h2>
        <p>{error}</p>
        <button onClick={() => setRetry((v) => v + 1)}>
          <RefreshCw size={17} />
          Retry
        </button>
      </div>
    );
  }

  const totals = analytics?.totals || {};
  const monthly = analytics?.monthlyGrowth || [];

  const maxValue = Math.max(
    1,
    ...monthly.flatMap((item) => [
      item.students,
      item.recruiters,
      item.jobs,
    ])
  );

  const cards = [
    {
      title: "Total Members",
      value: totals.members,
      subtitle: "Students + Recruiters",
      icon: Users,
      color: "blue",
    },
    {
      title: "Total Students",
      value: totals.students,
      subtitle: "Registered students",
      icon: Users,
      color: "purple",
    },
    {
      title: "Total Recruiters",
      value: totals.recruiters,
      subtitle: "Registered recruiters",
      icon: Building2,
      color: "orange",
    },
    {
      title: "Total Jobs",
      value: totals.jobs,
      subtitle: "Jobs posted",
      icon: BriefcaseBusiness,
      color: "green",
    },
  ];

  return (
    <div className="business-dashboard">

      {/* HEADER */}

      <div className="business-header">
        <div>
          <div className="business-heading-small">
            <ShieldCheck size={16} />
            GRONXTIY ADMINISTRATION
          </div>

          <h1>Business Overview</h1>

          <p>
            Welcome back, {admin?.name || "Admin"}.
            Here's your platform performance.
          </p>
        </div>

        <button
          className="business-refresh"
          onClick={() => setRetry((v) => v + 1)}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* STATISTICS */}

      <div className="business-stat-grid">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              className="business-stat-card"
              key={card.title}
            >
              <div className="business-stat-top">
                <div className={`business-stat-icon ${card.color}`}>
                  <Icon size={23} />
                </div>

                <TrendingUp size={18} className="business-trend" />
              </div>

              <h2>
                {Number(card.value || 0).toLocaleString("en-IN")}
              </h2>

              <h3>{card.title}</h3>
              <p>{card.subtitle}</p>
            </div>
          );
        })}
      </div>

      {/* MONTHLY ANALYTICS */}

      <div className="business-chart-card">
        <div className="business-chart-header">
          <div>
            <h2>Platform Growth</h2>
            <p>Monthly registrations and job postings</p>
          </div>

          <span>Last 6 months</span>
        </div>

        <div className="business-legend">
          <span>
            <i className="legend-student" />
            Students
          </span>

          <span>
            <i className="legend-recruiter" />
            Recruiters
          </span>

          <span>
            <i className="legend-jobs" />
            Jobs
          </span>
        </div>

        <div className="business-chart">
          {monthly.map((item) => (
            <div
              className="business-chart-column"
              key={item.month}
            >
              <div className="business-bars">

                <div
                  className="business-bar student-bar"
                  style={{
                    height: `${(item.students / maxValue) * 100}%`,
                  }}
                  title={`Students: ${item.students}`}
                />

                <div
                  className="business-bar recruiter-bar"
                  style={{
                    height: `${(item.recruiters / maxValue) * 100}%`,
                  }}
                  title={`Recruiters: ${item.recruiters}`}
                />

                <div
                  className="business-bar jobs-bar"
                  style={{
                    height: `${(item.jobs / maxValue) * 100}%`,
                  }}
                  title={`Jobs: ${item.jobs}`}
                />

              </div>

              <span>{item.month}</span>
            </div>
          ))}
        </div>
      </div>

      {/* MONTHLY DETAILS */}

      <div className="business-table-card">
        <h2>Monthly Performance</h2>

        <div className="business-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Month</th>
                <th>Students</th>
                <th>Recruiters</th>
                <th>Jobs</th>
              </tr>
            </thead>

            <tbody>
              {monthly.map((item) => (
                <tr key={item.month}>
                  <td>{item.month}</td>
                  <td>{item.students}</td>
                  <td>{item.recruiters}</td>
                  <td>{item.jobs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="business-admin-footer">
        Logged in as {admin?.email || "Administrator"}
      </p>

    </div>
  );
}


import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import {
  LayoutDashboard,
  Users,
  Building2,
  BookOpen,
  BriefcaseBusiness,
  GraduationCap,
  MessageCircle,
  Flag,
  Trash2,
  LogOut,
  ShieldCheck,
} from "lucide-react";

import "./AdminLayout.css";

// Admin pages
import AdminDashboard from "./AdminDashboard";
import AdminStudents from "./AdminStudents";
import AdminRecruiters from "./AdminRecruiters";
import AdminCourses from "./AdminCourses";
import AdminJobs from "./AdminJobs";
import AdminSupportRequests from "./AdminSupportRequests";
import AdminUserReports from "./AdminUserReports";
import AdminDeletionRequests from "./AdminDeletionRequests";
import AdminSeeCourses from "./AdminSeeCourses";




const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export default function AdminLayout() {
  const navigate = useNavigate();

  // Active page
  const [active, setActive] = useState(() => {
    try {
      return sessionStorage.getItem("adminActiveTab") || "Dashboard";
    } catch {
      return "Dashboard";
    }
  });

  const [loggingOut, setLoggingOut] = useState(false);

  // Admin profile
  let user = null;

  try {
    user = JSON.parse(localStorage.getItem("adminUser") || "null");
  } catch {
    user = null;
  }

  // Save active page
  useEffect(() => {
    try {
      sessionStorage.setItem("adminActiveTab", active);
    } catch (error) {
      console.log("Session storage error:", error);
    }
  }, [active]);

  // Logout
  const handleLogout = async () => {
    if (loggingOut) return;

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
      localStorage.removeItem("adminToken");
      localStorage.removeItem("adminUser");
      localStorage.removeItem("adminRole");
      sessionStorage.removeItem("adminActiveTab");

      navigate("/admin/login", { replace: true });
    }
  };

  // Admin menu
  const menuItems = [
    {
      name: "Dashboard",
      icon: <LayoutDashboard size={20} />,
    },
    {
      name: "Students",
      icon: <Users size={20} />,
    },
    {
      name: "Recruiters",
      icon: <Building2 size={20} />,
    },
    {
      name: "Courses",
      icon: <BookOpen size={20} />,
    },
    {
      name: "See Courses",
      icon: <GraduationCap size={20} />,
    },
    {
      name: "Jobs",
      icon: <BriefcaseBusiness size={20} />,
    },
    {
      name: "Help Requests",
      icon: <MessageCircle size={20} />,
    },
    {
      name: "User Reports",
      icon: <Flag size={20} />,
    },
    {
      name: "Account Deletion",
      icon: <Trash2 size={20} />,
    },
  ];

  // Change page
  const handleTabChange = (nextTab) => {
    setActive(nextTab);
  };

  // Render selected admin page
  const renderPage = () => {
    switch (active) {
      case "Dashboard":
        return <AdminDashboard />;

      case "Students":
        return <AdminStudents />;

      case "Recruiters":
        return <AdminRecruiters />;

      case "Courses":
        return <AdminCourses />;

      case "See Courses":
        return <AdminSeeCourses />;

      case "Jobs":
        return <AdminJobs />;

      case "Help Requests":
        return <AdminSupportRequests />;

      case "User Reports":
        return <AdminUserReports />;

      case "Account Deletion":
        return <AdminDeletionRequests />;

      default:
        return <AdminDashboard />;
    }
  };

  return (
    <div className="admin-dashboard-container">

      {/* SIDEBAR */}
      <aside className="admin-sidebar">

        {/* LOGO */}
        <div className="admin-brand">
          <div className="admin-brand-icon">
            <ShieldCheck size={25} />
          </div>

          <div className="admin-brand-text">
            <h2>Gronxtiy</h2>
            <span>ADMIN PANEL</span>
          </div>
        </div>

        {/* ADMIN PROFILE 
        <div className="admin-profile">
          <div className="admin-avatar">
            {(user?.name || "A").charAt(0).toUpperCase()}
          </div>

          <div className="admin-profile-info">
            <strong>{user?.name || "Admin"}</strong>
            <span>Administrator</span>
          </div>
        </div>*/}

        <div className="admin-menu-label">
          MAIN MENU
        </div>

        {/* MENU ITEMS */}
        <nav className="admin-nav">
          {menuItems.map((item) => (
            <AdminSidebarItem
              key={item.name}
              icon={item.icon}
              text={item.name}
              active={active === item.name}
              onClick={() => handleTabChange(item.name)}
            />
          ))}
        </nav>

        {/* LOGOUT */}
        <div className="admin-sidebar-bottom">
          <AdminSidebarItem
            icon={<LogOut size={20} />}
            text={loggingOut ? "Logging out..." : "Logout"}
            onClick={handleLogout}
          />

          <p className="admin-version">
            Gronxtiy Admin • v1.0
          </p>
        </div>

      </aside>

      {/* RIGHT CONTENT */}
      <main className="admin-main">

        <header className="admin-topbar">
          <div className="admin-topbar-title">
            <span>Gronxtiy</span>
            <small>Administration</small>
          </div>

          <div className="admin-topbar-right">
            <span className="admin-status-dot" />
            System Admin
          </div>
        </header>

        <section className="admin-content">
          {renderPage()}
        </section>

      </main>
    </div>
  );
}

// SIDEBAR ITEM
function AdminSidebarItem({
  icon,
  text,
  active,
  onClick,
}) {
  return (
    <div
      onClick={onClick}
      className={`admin-sidebar-item ${
        active ? "active" : ""
      }`}
    >
      {icon}
      <span>{text}</span>
    </div>
  );
}

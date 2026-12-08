import React, { useState, useMemo, useEffect } from "react";
import axios from "axios";

import {
  Search,
  MapPin,
  CalendarDays,
  Users,
  Eye,
  Pencil,
  Trash2,
  BriefcaseBusiness,
  Clock,
  PlusCircle,
} from "lucide-react";

import "./MyWalkIns.css";

export default function MyWalkIns() {
  const [activeFilter, setActiveFilter] = useState("all");
  const [search, setSearch] = useState("");

  // Backend integration will populate this array.
  const [walkIns, setWalkIns] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchWalkIns = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(`${API_BASE}/api/recruiter/walkin`, {
        headers: getAuthHeaders(),
      });

      setWalkIns(response.data.drives || []);
    } catch (error) {
      console.error("Fetch recruiter walk-ins error:", error);

      setError(
        error.response?.data?.message || "Unable to load your walk-in drives.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWalkIns();
  }, []);

  const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

  const getAuthHeaders = () => ({
    Authorization: `Bearer ${
      localStorage.getItem("token") || localStorage.getItem("authToken")
    }`,
  });

  const filters = [
    { id: "all", label: "All Walk-ins" },
    { id: "published", label: "Published" },
    { id: "draft", label: "Drafts" },
    { id: "expired", label: "Expired" },
  ];

  const filteredWalkIns = useMemo(() => {
    return walkIns.filter((item) => {
      const matchesFilter =
        activeFilter === "all" || item.status === activeFilter;

      const searchText = search.toLowerCase();

      const matchesSearch =
        (item.jobTitle || "").toLowerCase().includes(searchText) ||
        (item.companyName || "").toLowerCase().includes(searchText) ||
        (item.city || "").toLowerCase().includes(searchText) ||
        (item.area || "").toLowerCase().includes(searchText);

      return matchesFilter && matchesSearch;
    });
  }, [walkIns, activeFilter, search]);

  const getCounts = (status) => {
    if (status === "all") return walkIns.length;

    return walkIns.filter((item) => item.status === status).length;
  };

  const handleEdit = (item) => {
    alert("Edit functionality will be connected to the Walk-in form.");
  };

  const handleDelete = (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this walk-in drive?",
    );

    if (!confirmDelete) return;

    // Actual backend deletion will be connected later.
    setWalkIns((prev) => prev.filter((item) => item._id !== id));
  };

  const handleViewApplications = (item) => {
    // Applications tab integration will be added through WalkIn.jsx.
    alert("Applicant details will be connected next.");
  };

  const formatDate = (date) => {
    if (!date) return "Date not specified";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="my-walkins-page">
      {/* Heading */}
      <div className="my-walkins-heading">
        <div>
          <h2>My Walk-in Drives</h2>
          <p>Manage your published, draft and completed walk-in drives.</p>
        </div>
      </div>

      {/* Statistics */}
      <div className="my-walkins-stats">
        <div className="my-walkins-stat-card">
          <div className="my-walkins-stat-icon blue">
            <BriefcaseBusiness size={21} />
          </div>
          <div>
            <h3>{getCounts("all")}</h3>
            <p>Total Walk-ins</p>
          </div>
        </div>

        <div className="my-walkins-stat-card">
          <div className="my-walkins-stat-icon green">
            <Eye size={21} />
          </div>
          <div>
            <h3>{getCounts("published")}</h3>
            <p>Published</p>
          </div>
        </div>

        <div className="my-walkins-stat-card">
          <div className="my-walkins-stat-icon orange">
            <Clock size={21} />
          </div>
          <div>
            <h3>{getCounts("draft")}</h3>
            <p>Drafts</p>
          </div>
        </div>

        <div className="my-walkins-stat-card">
          <div className="my-walkins-stat-icon red">
            <CalendarDays size={21} />
          </div>
          <div>
            <h3>{getCounts("expired")}</h3>
            <p>Expired</p>
          </div>
        </div>
      </div>

      {/* Filters and search */}
      <div className="my-walkins-toolbar">
        <div className="my-walkins-filters">
          {filters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              className={activeFilter === filter.id ? "active" : ""}
              onClick={() => setActiveFilter(filter.id)}
            >
              {filter.label}
              <span>{getCounts(filter.id)}</span>
            </button>
          ))}
        </div>

        <div className="my-walkins-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search job, company or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Walk-in cards */}
      
<div className="my-walkins-list">
  {loading ? (
    <div className="my-walkins-empty">
      Loading your walk-in drives...
    </div>
  ) : error ? (
    <div className="my-walkins-empty">
      <h3>Unable to load walk-ins</h3>
      <p>{error}</p>
      <button type="button" onClick={fetchWalkIns}>
        Try Again
      </button>
    </div>
  ) : filteredWalkIns.length > 0 ? (
    filteredWalkIns.map((item) => (
      <div className="my-walkin-card" key={item._id}>
        <div className="my-walkin-card-top">
          <div className="my-walkin-company">
            <div className="my-walkin-logo">
              {item.companyLogoUrl ? (
                <img src={item.companyLogoUrl} alt={item.companyName} />
              ) : (
                <BriefcaseBusiness size={25} />
              )}
            </div>

            <div>
              <h3>{item.jobTitle}</h3>
              <p>{item.companyName}</p>
            </div>
          </div>

          <span className={`my-walkin-status ${item.status}`}>
            {item.status}
          </span>
        </div>

        <div className="my-walkin-details">
          <div>
            <MapPin size={16} />
            <span>
              {[item.area, item.city, item.state]
                .filter(Boolean)
                .join(", ") || "Location not specified"}
            </span>
          </div>

          <div>
            <CalendarDays size={16} />
            <span>{formatDate(item.interviewDate)}</span>
          </div>

          <div>
            <Users size={16} />
            <span>{item.applicationCount || 0} Applications</span>
          </div>
        </div>

        <div className="my-walkin-card-actions">
          <button
            type="button"
            className="my-walkin-applicants-btn"
            onClick={() => handleViewApplications(item)}
          >
            <Users size={16} />
            View Applicants
          </button>

          <button
            type="button"
            className="my-walkin-edit-btn"
            onClick={() => handleEdit(item)}
          >
            <Pencil size={16} />
            Edit
          </button>

          <button
            type="button"
            className="my-walkin-delete-btn"
            onClick={() => handleDelete(item._id)}
          >
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      </div>
    ))
  ) : (
    <div className="my-walkins-empty">
      <div className="my-walkins-empty-icon">
        <BriefcaseBusiness size={35} />
      </div>

      <h3>
        {search
          ? "No matching walk-ins found"
          : activeFilter === "all"
            ? "No Walk-in Drives Yet"
            : `No ${activeFilter} walk-ins`}
      </h3>

      <p>
        {search
          ? "Try searching with another job title, company or location."
          : "Your walk-in drives will appear here when you create and save them."}
      </p>
    </div>
  )}
</div>



















    </div>
  );
}


import React, { useState, useMemo } from "react";
import {
  Search,
  Users,
  UserCheck,
  Clock,
  XCircle,
  MapPin,
  CalendarDays,
  Eye,
  FileText,
  CheckCircle,
  X,
  BriefcaseBusiness,
} from "lucide-react";

import "./WalkInApplications.css";

export default function WalkInApplications() {
  const [applications, setApplications] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedApplicant, setSelectedApplicant] = useState(null);

  const filters = [
    { id: "all", label: "All Applications" },
    { id: "pending", label: "Pending" },
    { id: "shortlisted", label: "Shortlisted" },
    { id: "rejected", label: "Rejected" },
  ];

  const filteredApplications = useMemo(() => {
    return applications.filter((item) => {
      const matchesFilter =
        activeFilter === "all" ||
        item.status === activeFilter;

      const query = search.toLowerCase();

      const matchesSearch =
        (item.studentName || "").toLowerCase().includes(query) ||
        (item.jobTitle || "").toLowerCase().includes(query) ||
        (item.email || "").toLowerCase().includes(query) ||
        (item.city || "").toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [applications, activeFilter, search]);

  const countStatus = (status) => {
    if (status === "all") return applications.length;

    return applications.filter(
      (item) => item.status === status
    ).length;
  };

  const updateStatus = (id, status) => {
    setApplications((prev) =>
      prev.map((item) =>
        item._id === id ? { ...item, status } : item
      )
    );

    setSelectedApplicant((prev) =>
      prev?._id === id ? { ...prev, status } : prev
    );
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="walkin-applications-page">

      {/* Header */}
      <div className="walkin-applications-heading">
        <div>
          <h2>Walk-in Applications</h2>
          <p>Review and manage students who applied to your walk-in drives.</p>
        </div>
      </div>

      {/* Statistics */}
      <div className="walkin-app-stats">

        <div className="walkin-app-stat-card">
          <div className="walkin-app-stat-icon blue">
            <Users size={22} />
          </div>
          <div>
            <h3>{countStatus("all")}</h3>
            <p>Total Applications</p>
          </div>
        </div>

        <div className="walkin-app-stat-card">
          <div className="walkin-app-stat-icon orange">
            <Clock size={22} />
          </div>
          <div>
            <h3>{countStatus("pending")}</h3>
            <p>Pending</p>
          </div>
        </div>

        <div className="walkin-app-stat-card">
          <div className="walkin-app-stat-icon green">
            <UserCheck size={22} />
          </div>
          <div>
            <h3>{countStatus("shortlisted")}</h3>
            <p>Shortlisted</p>
          </div>
        </div>

        <div className="walkin-app-stat-card">
          <div className="walkin-app-stat-icon red">
            <XCircle size={22} />
          </div>
          <div>
            <h3>{countStatus("rejected")}</h3>
            <p>Rejected</p>
          </div>
        </div>

      </div>

      {/* Filters */}
      <div className="walkin-app-toolbar">

        <div className="walkin-app-filters">
          {filters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              className={activeFilter === filter.id ? "active" : ""}
              onClick={() => setActiveFilter(filter.id)}
            >
              {filter.label}
              <span>{countStatus(filter.id)}</span>
            </button>
          ))}
        </div>

        <div className="walkin-app-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search student, job or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

      </div>

      {/* Applicant list */}
      <div className="walkin-app-list">

        {filteredApplications.length > 0 ? (
          filteredApplications.map((item) => (

            <div className="walkin-app-card" key={item._id}>

              <div className="walkin-applicant-info">

                <div className="walkin-applicant-avatar">
                  {item.profileImage ? (
                    <img src={item.profileImage} alt={item.studentName} />
                  ) : (
                    (item.studentName || "S").charAt(0).toUpperCase()
                  )}
                </div>

                <div className="walkin-applicant-details">
                  <h3>{item.studentName}</h3>
                  <p>{item.email}</p>
                  <span>
                    <BriefcaseBusiness size={14} />
                    {item.jobTitle}
                  </span>
                </div>

              </div>

              <div className="walkin-app-meta">

                <div>
                  <MapPin size={15} />
                  {item.city || "Location not available"}
                </div>

                <div>
                  <CalendarDays size={15} />
                  Applied: {formatDate(item.appliedAt)}
                </div>

              </div>

              <div className="walkin-app-card-footer">

                <span className={`walkin-app-status ${item.status}`}>
                  {item.status}
                </span>

                <div className="walkin-app-actions">

                  <button
                    type="button"
                    className="walkin-view-btn"
                    onClick={() => setSelectedApplicant(item)}
                  >
                    <Eye size={15} />
                    View
                  </button>

                  {item.resumeUrl && (
                    <a
                      href={item.resumeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="walkin-resume-btn"
                    >
                      <FileText size={15} />
                      Resume
                    </a>
                  )}

                  {item.status === "pending" && (
                    <>
                      <button
                        type="button"
                        className="walkin-shortlist-btn"
                        onClick={() =>
                          updateStatus(item._id, "shortlisted")
                        }
                      >
                        <CheckCircle size={15} />
                        Shortlist
                      </button>

                      <button
                        type="button"
                        className="walkin-reject-btn"
                        onClick={() =>
                          updateStatus(item._id, "rejected")
                        }
                      >
                        <XCircle size={15} />
                        Reject
                      </button>
                    </>
                  )}

                </div>

              </div>

            </div>

          ))
        ) : (

          <div className="walkin-app-empty">
            <Users size={38} />
            <h3>
              {search
                ? "No matching applications found"
                : "No Applications Yet"}
            </h3>
            <p>
              Applications received from students will appear here.
            </p>
          </div>

        )}

      </div>

      {/* Applicant details modal */}
      {selectedApplicant && (
        <div
          className="walkin-app-modal-overlay"
          onClick={() => setSelectedApplicant(null)}
        >
          <div
            className="walkin-app-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="walkin-app-modal-header">
              <h3>Applicant Details</h3>
              <button
                type="button"
                onClick={() => setSelectedApplicant(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="walkin-app-modal-body">

              <div className="walkin-modal-profile">
                <div className="walkin-applicant-avatar large">
                  {selectedApplicant.profileImage ? (
                    <img
                      src={selectedApplicant.profileImage}
                      alt={selectedApplicant.studentName}
                    />
                  ) : (
                    (selectedApplicant.studentName || "S")
                      .charAt(0).toUpperCase()
                  )}
                </div>

                <div>
                  <h3>{selectedApplicant.studentName}</h3>
                  <p>{selectedApplicant.email}</p>
                </div>
              </div>

              <div className="walkin-modal-info-grid">

                <div>
                  <label>Phone</label>
                  <p>{selectedApplicant.phone || "Not provided"}</p>
                </div>

                <div>
                  <label>Education</label>
                  <p>{selectedApplicant.education || "Not provided"}</p>
                </div>

                <div>
                  <label>Skills</label>
                  <p>{selectedApplicant.skills || "Not provided"}</p>
                </div>

                <div>
                  <label>Experience</label>
                  <p>{selectedApplicant.experience || "Not provided"}</p>
                </div>

                <div>
                  <label>Applied Job</label>
                  <p>{selectedApplicant.jobTitle}</p>
                </div>

                <div>
                  <label>Applied Date</label>
                  <p>{formatDate(selectedApplicant.appliedAt)}</p>
                </div>

              </div>

              {selectedApplicant.resumeUrl && (
                <a
                  href={selectedApplicant.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="walkin-modal-resume"
                >
                  <FileText size={17} />
                  View Student Resume
                </a>
              )}

              <div className="walkin-modal-status">
                <label>Application Status</label>

                <select
                  value={selectedApplicant.status}
                  onChange={(e) =>
                    updateStatus(selectedApplicant._id, e.target.value)
                  }
                >
                  <option value="pending">Pending</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}

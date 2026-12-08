
import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import {
  Search,
  MapPin,
  CalendarDays,
  Clock,
  BriefcaseBusiness,
  Building2,
  Users,
  IndianRupee,
  CheckCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import "./StudentWalkIn.css";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken");

const getHeaders = () => ({
  Authorization: `Bearer ${getToken()}`,
});

const formatDate = (dateString) => {
  if (!dateString) return "Date not available";

  const [year, month, day] = dateString.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatSalary = (min, max) => {
  if (!min && !max) return "Not specified";

  const format = (value) =>
    Number(value).toLocaleString("en-IN");

  if (min && max) return `₹${format(min)} - ₹${format(max)}`;
  if (min) return `From ₹${format(min)}`;
  return `Up to ₹${format(max)}`;
};

export default function StudentWalkIn() {
  const [activeTab, setActiveTab] = useState("drives");

  const [drives, setDrives] = useState([]);
  const [applications, setApplications] = useState([]);
  const [locations, setLocations] = useState([]);

  const [search, setSearch] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [dateFilter, setDateFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applyingId, setApplyingId] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  const fetchDrives = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API_BASE}/api/student/walkin`,
        {
          headers: getHeaders(),
          params: {
            search,
            city: selectedCity,
            date: dateFilter,
          },
        }
      );

      setDrives(response.data.drives || []);
    } catch (err) {
      console.error("Fetch walk-in drives error:", err);
      setError(
        err.response?.data?.message || "Unable to load walk-in drives."
      );
    } finally {
      setLoading(false);
    }
  }, [search, selectedCity, dateFilter]);

  const fetchLocations = async () => {
    try {
      const response = await axios.get(
        `${API_BASE}/api/student/walkin/locations`,
        { headers: getHeaders() }
      );

      setLocations(response.data.locations || []);
    } catch (err) {
      console.error("Fetch walk-in locations error:", err);
    }
  };

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API_BASE}/api/student/walkin/my-applications`,
        { headers: getHeaders() }
      );

      setApplications(response.data.applications || []);
    } catch (err) {
      console.error("Fetch walk-in applications error:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load your applications."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  useEffect(() => {
    if (activeTab === "drives") {
      fetchDrives();
    } else {
      fetchApplications();
    }
  }, [activeTab, fetchDrives]);

  const handleApply = async (driveId) => {
    const confirmed = window.confirm(
      "Are you sure you want to apply for this walk-in drive?"
    );

    if (!confirmed) return;

    try {
      setApplyingId(driveId);
      setError("");
      setSuccessMessage("");

      const response = await axios.post(
        `${API_BASE}/api/student/walkin/${driveId}/apply`,
        {},
        { headers: getHeaders() }
      );

      setSuccessMessage(
        response.data.message || "Successfully applied for this walk-in drive."
      );

      await fetchDrives();
    } catch (err) {
      console.error("Walk-in apply error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to apply. Please try again."
      );

      if (err.response?.status === 409) {
        await fetchDrives();
      }
    } finally {
      setApplyingId(null);
    }
  };

  const getDriveFromApplication = (application) => {
    const drive = application.walkInDriveId;

    if (drive && typeof drive === "object") {
      return drive;
    }

    return application.drive || application.walkInDrive || {};
  };

  const getStatusClass = (status) => {
    switch ((status || "pending").toLowerCase()) {
      case "shortlisted":
        return "shortlisted";
      case "rejected":
        return "rejected";
      default:
        return "pending";
    }
  };

  const renderDriveCard = (drive) => (
    <div className="student-walkin-card" key={drive._id}>
      <div className="student-walkin-card-top">
        <div className="student-walkin-company">
          {drive.companyLogoUrl ? (
            <img
              src={drive.companyLogoUrl}
              alt={drive.companyName || "Company"}
              className="student-walkin-logo"
            />
          ) : (
            <div className="student-walkin-logo-placeholder">
              <Building2 size={25} />
            </div>
          )}

          <div>
            <h3>{drive.jobTitle}</h3>
            <p>{drive.companyName}</p>
          </div>
        </div>

        <span className="student-walkin-type">
          <BriefcaseBusiness size={14} />
          Walk-in
        </span>
      </div>

      {drive.description && (
        <p className="student-walkin-description">
          {drive.description}
        </p>
      )}

      <div className="student-walkin-details">
        <div>
          <CalendarDays size={17} />
          <span>{formatDate(drive.interviewDate)}</span>
        </div>

        {(drive.startTime || drive.endTime) && (
          <div>
            <Clock size={17} />
            <span>
              {drive.startTime || ""}
              {drive.startTime && drive.endTime ? " - " : ""}
              {drive.endTime || ""}
            </span>
          </div>
        )}

        <div>
          <MapPin size={17} />
          <span>
            {[drive.area, drive.city, drive.state]
              .filter(Boolean)
              .join(", ") || "Location not specified"}
          </span>
        </div>

        {(drive.minSalary || drive.maxSalary) && (
          <div>
            <IndianRupee size={17} />
            <span>
              {formatSalary(drive.minSalary, drive.maxSalary)}
            </span>
          </div>
        )}

        {drive.vacancies && (
          <div>
            <Users size={17} />
            <span>{drive.vacancies} vacancies</span>
          </div>
        )}
      </div>

      {drive.skills && (
        <div className="student-walkin-skills">
          <strong>Skills:</strong>
          <div>
            {(Array.isArray(drive.skills)
              ? drive.skills
              : String(drive.skills).split(",")
            ).map((skill, index) => (
              <span key={index}>{String(skill).trim()}</span>
            ))}
          </div>
        </div>
      )}

      {drive.qualification && (
        <p className="student-walkin-extra">
          <strong>Qualification:</strong> {drive.qualification}
        </p>
      )}

      {drive.experience && (
        <p className="student-walkin-extra">
          <strong>Experience:</strong> {drive.experience}
        </p>
      )}

      {drive.address && (
        <p className="student-walkin-extra">
          <strong>Address:</strong> {drive.address}
        </p>
      )}

      {drive.instructions && (
        <p className="student-walkin-extra">
          <strong>Instructions:</strong> {drive.instructions}
        </p>
      )}

      <div className="student-walkin-card-bottom">
        <span className="student-walkin-applicants">
          {drive.applicationCount || 0} applicants
        </span>

        {drive.hasApplied ? (
          <button className="student-walkin-applied-btn" disabled>
            <CheckCircle size={16} />
            Applied
          </button>
        ) : (
          <button
            className="student-walkin-apply-btn"
            onClick={() => handleApply(drive._id)}
            disabled={applyingId === drive._id}
          >
            {applyingId === drive._id
              ? "Applying..."
              : "Apply Now"}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="student-walkin-page">
      <div className="student-walkin-heading">
        <div>
          <h2>Walk-in Drives</h2>
          <p>
            Discover companies conducting walk-in interviews and apply directly.
          </p>
        </div>

        <button
          className="student-walkin-refresh"
          onClick={
            activeTab === "drives" ? fetchDrives : fetchApplications
          }
          title="Refresh"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      <div className="student-walkin-tabs">
        <button
          className={activeTab === "drives" ? "active" : ""}
          onClick={() => {
            setSuccessMessage("");
            setActiveTab("drives");
          }}
        >
          Available Drives
        </button>

        <button
          className={activeTab === "applications" ? "active" : ""}
          onClick={() => {
            setSuccessMessage("");
            setActiveTab("applications");
          }}
        >
          My Applications
        </button>
      </div>

      {successMessage && (
        <div className="student-walkin-success">
          <CheckCircle size={18} />
          {successMessage}
        </div>
      )}

      {error && (
        <div className="student-walkin-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {activeTab === "drives" && (
        <>
          <div className="student-walkin-filters">
            <div className="student-walkin-search">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search job title or company..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
            >
              <option value="">All Locations</option>
              {locations.map((location, index) => {
                const city =
                  typeof location === "string"
                    ? location
                    : location.city || location.name || "";

                return (
                  <option key={index} value={city}>
                    {city}
                  </option>
                );
              })}
            </select>

            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            >
              <option value="all">All Upcoming</option>
              <option value="today">Today</option>
              <option value="tomorrow">Tomorrow</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </div>

          {loading ? (
            <div className="student-walkin-loading">
              Loading walk-in drives...
            </div>
          ) : drives.length > 0 ? (
            <div className="student-walkin-list">
              {drives.map(renderDriveCard)}
            </div>
          ) : (
            <div className="student-walkin-empty">
              <BriefcaseBusiness size={40} />
              <h3>No walk-in drives found</h3>
              <p>
                There are no matching published walk-in drives right now.
                Try changing your search or filters.
              </p>
            </div>
          )}
        </>
      )}

      {activeTab === "applications" && (
        <>
          {loading ? (
            <div className="student-walkin-loading">
              Loading your applications...
            </div>
          ) : applications.length > 0 ? (
            <div className="student-walkin-list">
              {applications.map((application) => {
                const drive = getDriveFromApplication(application);
                const status = application.status || "pending";

                return (
                  <div
                    className="student-walkin-card"
                    key={application._id}
                  >
                    <div className="student-walkin-card-top">
                      <div className="student-walkin-company">
                        {drive.companyLogoUrl || drive.companyLogo ? (
                          <img
                            src={
                              drive.companyLogoUrl || drive.companyLogo
                            }
                            alt={drive.companyName || "Company"}
                            className="student-walkin-logo"
                          />
                        ) : (
                          <div className="student-walkin-logo-placeholder">
                            <Building2 size={25} />
                          </div>
                        )}

                        <div>
                          <h3>
                            {drive.jobTitle || "Walk-in Drive"}
                          </h3>
                          <p>
                            {drive.companyName || "Company"}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`student-walkin-status ${getStatusClass(
                          status
                        )}`}
                      >
                        {status}
                      </span>
                    </div>

                    <div className="student-walkin-details">
                      {drive.interviewDate && (
                        <div>
                          <CalendarDays size={17} />
                          <span>
                            {formatDate(drive.interviewDate)}
                          </span>
                        </div>
                      )}

                      {drive.city && (
                        <div>
                          <MapPin size={17} />
                          <span>
                            {[drive.area, drive.city, drive.state]
                              .filter(Boolean)
                              .join(", ")}
                          </span>
                        </div>
                      )}
                    </div>

                    <p className="student-walkin-applied-date">
                      Applied on:{" "}
                      {application.appliedAt
                        ? new Date(application.appliedAt).toLocaleDateString(
                            "en-IN"
                          )
                        : "Not available"}
                    </p>

                    {application.recruiterNote && (
                      <p className="student-walkin-extra">
                        <strong>Recruiter note:</strong>{" "}
                        {application.recruiterNote}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="student-walkin-empty">
              <BriefcaseBusiness size={40} />
              <h3>No applications yet</h3>
              <p>
                When you apply for a walk-in drive, your application
                will appear here.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

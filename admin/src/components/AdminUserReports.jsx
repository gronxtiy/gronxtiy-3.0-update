
import { useEffect, useState } from "react";
import axios from "axios";
import {
  User,
  FileText,
  Video,
  Image as ImageIcon,
  Calendar,
  Mail,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import "./AdminUserReports.css";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export default function AdminUserReports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [filter, setFilter] = useState("all");

  const getAuthConfig = () => {
    const token = localStorage.getItem("adminToken");

    if (!token) {
      window.location.replace("/admin/login");
      return null;
    }

    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };
  };

  const handleAuthError = (err) => {
    if (
      err.response?.status === 401 ||
      err.response?.status === 403
    ) {
      localStorage.removeItem("adminToken");
      localStorage.removeItem("adminUser");
      localStorage.removeItem("adminRole");

      window.location.replace("/admin/login");
      return true;
    }

    return false;
  };

  const fetchReports = async () => {
    const config = getAuthConfig();

    if (!config) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const res = await axios.get(
        `${API_BASE}/api/admin/user-reports`,
        config
      );

      setReports(res.data.reports || []);
    } catch (err) {
      console.error("Fetch reports error:", err);

      if (handleAuthError(err)) return;

      alert(err.response?.data?.message || "Failed to fetch reports");
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    const config = getAuthConfig();
    if (!config) return;

    try {
      setUpdatingId(id);

      const res = await axios.put(
        `${API_BASE}/api/admin/user-reports/${id}/status`,
        { status },
        config
      );

      setReports((previous) =>
        previous.map((item) =>
          item._id === id
            ? { ...item, status: res.data.report?.status || status }
            : item
        )
      );
    } catch (err) {
      console.error("Update report status error:", err);

      if (handleAuthError(err)) return;

      alert(
        err.response?.data?.message ||
          "Failed to update report status"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const filteredReports =
    filter === "all"
      ? reports
      : reports.filter((item) => item.reportType === filter);

  const getReportType = (item) => {
    if (item.reportType === "reel") return "Reel";
    if (item.reportType === "post") return "Post";
    return "User";
  };

  const getReportedContent = (item) => {
    return item.reportedContent || null;
  };

  const getMediaUrl = (item) => {
    const content = getReportedContent(item);

    if (!content) return "";

    if (item.reportType === "reel") {
      return content.thumbnail || content.videoUrl || "";
    }

    if (content.postType === "video") {
      return content.thumbnail || content.videoUrl || "";
    }

    return content.imageUrl || content.thumbnail || "";
  };

  const getContentText = (item) => {
    const content = getReportedContent(item);

    return (
      content?.content ||
      (item.reportType === "reel"
        ? item.reportedReelContent
        : item.reportedPostContent) ||
      ""
    );
  };

  const renderPerson = (person, fallbackName, fallbackEmail) => {
    const name = person?.name || fallbackName || "Unknown user";
    const email = person?.email || fallbackEmail || "No email available";
    const avatar = person?.avatar || "";

    return (
      <div className="report-person">
        {avatar ? (
          <img src={avatar} alt={name} className="report-person-avatar" />
        ) : (
          <div className="report-person-placeholder">
            <User size={22} />
          </div>
        )}

        <div className="report-person-info">
          <strong>{name}</strong>
          <span>{email}</span>
          {person?.role && (
            <small>{person.role}</small>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="admin-reports-loading">
        <RefreshCw className="report-spin" size={22} />
        <p>Loading reports...</p>
      </div>
    );
  }

  return (
    <div className="admin-reports-page">
      <div className="admin-reports-header">
        <div>
          <h1>Reports Management</h1>
          <p>Review reported users, posts, and reels.</p>
        </div>

        <button
          className="reports-refresh-btn"
          onClick={fetchReports}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="reports-summary">
        <div className="reports-summary-card">
          <span>Total Reports</span>
          <strong>{reports.length}</strong>
        </div>

        <div className="reports-summary-card">
          <span>Pending</span>
          <strong>
            {reports.filter((r) => r.status === "pending").length}
          </strong>
        </div>

        <div className="reports-summary-card">
          <span>Reviewed</span>
          <strong>
            {reports.filter((r) => r.status === "reviewed").length}
          </strong>
        </div>

        <div className="reports-summary-card">
          <span>Action Taken</span>
          <strong>
            {reports.filter((r) => r.status === "action-taken").length}
          </strong>
        </div>
      </div>

      <div className="reports-filter">
        {["all", "user", "post", "reel"].map((type) => (
          <button
            key={type}
            className={filter === type ? "active" : ""}
            onClick={() => setFilter(type)}
          >
            {type === "all"
              ? "All Reports"
              : `${type.charAt(0).toUpperCase()}${type.slice(1)} Reports`}
          </button>
        ))}
      </div>

      <div className="admin-reports-list">
        {filteredReports.length === 0 ? (
          <div className="reports-empty">
            <AlertTriangle size={34} />
            <h3>No reports found</h3>
            <p>There are no reports in this category.</p>
          </div>
        ) : (
          filteredReports.map((item) => {
            const content = getReportedContent(item);
            const mediaUrl = getMediaUrl(item);
            const contentText = getContentText(item);
            const reportType = getReportType(item);

            return (
              <div className="admin-report-card" key={item._id}>
                <div className="admin-report-top">
                  <div className="report-type-heading">
                    {item.reportType === "reel" ? (
                      <Video size={19} />
                    ) : item.reportType === "post" ? (
                      <FileText size={19} />
                    ) : (
                      <User size={19} />
                    )}

                    <h3>{reportType} Report</h3>
                  </div>

                  <span className={`report-status ${item.status}`}>
                    {item.status === "action-taken"
                      ? "Action Taken"
                      : item.status}
                  </span>
                </div>

                <div className="report-people-grid">
                  <div className="report-person-section">
                    <h4>Reported By</h4>
                    {renderPerson(
                      item.reportedBy,
                      item.reporterName,
                      item.reporterEmail
                    )}
                  </div>

                  <div className="report-person-section">
                    <h4>Reported User / Content Owner</h4>
                    {renderPerson(
                      item.reportedUser,
                      "Unknown user",
                      ""
                    )}
                  </div>
                </div>

                {item.reportType !== "user" && (
                  <div className="reported-content-section">
                    <h4>
                      {item.reportType === "reel"
                        ? "Reported Reel"
                        : "Reported Post"}
                    </h4>

                    {mediaUrl && (
                      <div className="reported-media-preview">
                        {item.reportType === "reel" ||
                        content?.postType === "video" ? (
                          <video
                            src={
                              content?.videoUrl || mediaUrl
                            }
                            poster={content?.thumbnail || undefined}
                            controls
                            preload="metadata"
                          />
                        ) : (
                          <img
                            src={mediaUrl}
                            alt="Reported content"
                          />
                        )}
                      </div>
                    )}

                    {contentText && (
                      <p className="reported-content-caption">
                        {contentText}
                      </p>
                    )}

                    {!content && (
                      <p className="reported-content-missing">
                        Original content is no longer available.
                        Saved report caption: {contentText || "No caption"}
                      </p>
                    )}

                    {content?._id && (
                      <small className="reported-content-id">
                        Content ID: {content._id}
                      </small>
                    )}
                  </div>
                )}

                <div className="report-details">
                  <p>
                    <AlertTriangle size={16} />
                    <strong>Reason:</strong>{" "}
                    {item.description || "Not provided"}
                  </p>

                  <p>
                    <Mail size={16} />
                    <strong>Reporter Email:</strong>{" "}
                    {item.reporterEmail || item.reportedBy?.email || "N/A"}
                  </p>

                  <p>
                    <Calendar size={16} />
                    <strong>Reported Date:</strong>{" "}
                    {item.createdAt
                      ? new Date(item.createdAt).toLocaleString()
                      : "N/A"}
                  </p>

                  <p>
                    <strong>Report ID:</strong> {item._id}
                  </p>
                </div>

                <div className="admin-report-actions">
                  <button
                    className="pending-btn"
                    disabled={
                      updatingId === item._id ||
                      item.status === "pending"
                    }
                    onClick={() => updateStatus(item._id, "pending")}
                  >
                    Pending
                  </button>

                  <button
                    className="reviewed-btn"
                    disabled={
                      updatingId === item._id ||
                      item.status === "reviewed"
                    }
                    onClick={() => updateStatus(item._id, "reviewed")}
                  >
                    Reviewed
                  </button>

                  <button
                    className="action-taken-btn"
                    disabled={
                      updatingId === item._id ||
                      item.status === "action-taken"
                    }
                    onClick={() => updateStatus(item._id, "action-taken")}
                  >
                    {updatingId === item._id
                      ? "Updating..."
                      : "Action Taken"}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

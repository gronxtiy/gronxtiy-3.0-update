import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./AdminList.css";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export default function AdminJobs() {
  const [jobs, setJobs] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

  // ================= CLEAR ADMIN SESSION =================

  const clearAdminSession = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
    localStorage.removeItem("adminRole");
  };

  // ================= ADMIN AUTH HEADERS =================

  const getAuthHeaders = () => {
    const token = localStorage.getItem("adminToken");

    if (!token) {
      navigate("/admin/login", { replace: true });
      return null;
    }

    return {
      Authorization: `Bearer ${token}`,
    };
  };

  // ================= HANDLE AUTH ERRORS =================

  const handleAuthError = (err) => {
    if (
      err.response?.status === 401 ||
      err.response?.status === 403
    ) {
      clearAdminSession();
      navigate("/admin/login", { replace: true });
      return true;
    }

    return false;
  };

  // ================= FETCH JOBS =================

  const fetchJobs = async () => {
    try {
      setLoading(true);
      setError("");

      if (!API_BASE) {
        throw new Error("API URL is not configured");
      }

      const headers = getAuthHeaders();

      if (!headers) return;

      const res = await axios.get(
        `${API_BASE}/api/admin/jobs`,
        { headers }
      );

      setJobs(res.data.jobs || []);

    } catch (err) {
      console.error(
        "Fetch jobs error:",
        err.response?.data || err.message
      );

      if (handleAuthError(err)) return;

      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to load jobs"
      );

    } finally {
      setLoading(false);
    }
  };

  // ================= DELETE JOB =================

  const handleDelete = async (id) => {
    const ok = window.confirm("Delete this job?");

    if (!ok) return;

    try {
      const headers = getAuthHeaders();

      if (!headers) return;

      await axios.delete(
        `${API_BASE}/api/admin/jobs/${id}`,
        { headers }
      );

      setJobs((prev) =>
        prev.filter((item) => item._id !== id)
      );

    } catch (err) {
      console.error(
        "Delete job error:",
        err.response?.data || err.message
      );

      if (handleAuthError(err)) return;

      alert(
        err.response?.data?.message ||
        "Delete failed"
      );
    }
  };

  // ================= LOAD JOBS =================

  useEffect(() => {
    fetchJobs();
  }, []);

  // ================= UI =================

  return (
    <div className="admin-list-page">

      <div className="top-bar">
        <h2>All Jobs</h2>

        <button onClick={() => navigate("/admin/dashboard")}>
          Back
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {loading ? (
        <p>Loading jobs...</p>
      ) : (
        <div className="list-grid">

          {jobs.length === 0 ? (
            <p>No jobs found.</p>
          ) : (
            jobs.map((job) => (
              <div className="list-card" key={job._id}>

                <h3>{job.title}</h3>

                <p>{job.department}</p>
                <p>{job.location}</p>
                <p>Status: {job.status}</p>

                <p>
                  Recruiter: {job.recruiterId?.name || "N/A"}
                </p>

                <div className="card-actions">

                  <button
                    onClick={() => navigate(`/admin/jobs/${job._id}`)}
                  >
                    View
                  </button>

                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(job._id)}
                  >
                    Delete
                  </button>

                </div>
              </div>
            ))
          )}

        </div>
      )}

    </div>
  );
}
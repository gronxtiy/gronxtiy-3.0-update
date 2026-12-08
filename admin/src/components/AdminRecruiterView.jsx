import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import "./AdminView.css";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export default function AdminRecruiterView() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [recruiter, setRecruiter] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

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

  // ================= FETCH RECRUITER =================

  const fetchRecruiter = async () => {
    try {
      setLoading(true);
      setError("");

      if (!API_BASE) {
        throw new Error("API URL is not configured");
      }

      const headers = getAuthHeaders();

      if (!headers) return;

      const res = await axios.get(
        `${API_BASE}/api/admin/recruiters/${id}`,
        { headers }
      );

      setRecruiter(res.data.recruiter);
      setJobs(res.data.jobs || []);

    } catch (err) {
      console.error(
        "Fetch recruiter error:",
        err.response?.data || err.message
      );

      if (handleAuthError(err)) return;

      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to load recruiter"
      );

    } finally {
      setLoading(false);
    }
  };

  // ================= DELETE RECRUITER =================

  const handleDelete = async () => {
    const ok = window.confirm("Delete this recruiter?");

    if (!ok) return;

    try {
      const headers = getAuthHeaders();

      if (!headers) return;

      await axios.delete(
        `${API_BASE}/api/admin/recruiters/${id}`,
        { headers }
      );

      navigate("/admin/recruiters");

    } catch (err) {
      console.error(
        "Delete recruiter error:",
        err.response?.data || err.message
      );

      if (handleAuthError(err)) return;

      alert(
        err.response?.data?.message ||
        "Delete failed"
      );
    }
  };

  // ================= LOAD RECRUITER =================

  useEffect(() => {
    fetchRecruiter();
  }, [id]);

  // ================= LOADING =================

  if (loading) {
    return <p className="loading">Loading...</p>;
  }

  if (error) {
    return <p className="error">{error}</p>;
  }

  if (!recruiter) {
    return <p className="error">Recruiter not found.</p>;
  }

  // ================= RECRUITER PROFILE UI =================

  return (
    <div className="admin-view-page">

      <div className="view-top">

        <button onClick={() => navigate("/admin/recruiters")}>
          Back
        </button>

        <button
          className="delete-btn"
          onClick={handleDelete}
        >
          Delete Recruiter
        </button>

      </div>

      <div className="profile-card">

        <h2>{recruiter.name}</h2>

        <p>
          <strong>Email:</strong> {recruiter.email}
        </p>

        <p>
          <strong>Company:</strong> {recruiter.company}
        </p>

        <p>
          <strong>Role:</strong> {recruiter.role}
        </p>

        <h3>Posted Jobs</h3>

        {jobs.length === 0 ? (
          <p>No jobs found</p>
        ) : (
          jobs.map((job) => (
            <div key={job._id} className="info-box">

              <p>
                <strong>Title:</strong> {job.title}
              </p>

              <p>
                <strong>Department:</strong> {job.department}
              </p>

              <p>
                <strong>Status:</strong> {job.status}
              </p>

            </div>
          ))
        )}

      </div>
    </div>
  );
}
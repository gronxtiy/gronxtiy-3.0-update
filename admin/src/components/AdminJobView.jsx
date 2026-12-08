
import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import "./AdminView.css";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export default function AdminJobView() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const getAuthConfig = () => {
    const token = localStorage.getItem("adminToken");

    if (!token) {
      navigate("/admin/login", { replace: true });
      return null;
    }

    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };
  };

  const handleAuthError = (err) => {
    if (err.response?.status === 401 || err.response?.status === 403) {
      localStorage.removeItem("adminToken");
      localStorage.removeItem("adminUser");
      localStorage.removeItem("adminRole");

      navigate("/admin/login", { replace: true });
      return true;
    }

    return false;
  };

  useEffect(() => {
    const fetchJob = async () => {
      setLoading(true);
      setError("");

      const config = getAuthConfig();
      if (!config) return;

      try {
        const res = await axios.get(
          `${API_BASE}/api/admin/jobs/${id}`,
          config
        );

        setJob(res.data.job);
      } catch (err) {
        if (handleAuthError(err)) return;

        setError(err.response?.data?.message || "Failed to load job");
      } finally {
        setLoading(false);
      }
    };

    fetchJob();
  }, [id]);

  const handleDelete = async () => {
    const ok = window.confirm("Delete this job?");
    if (!ok) return;

    const config = getAuthConfig();
    if (!config) return;

    try {
      await axios.delete(
        `${API_BASE}/api/admin/jobs/${id}`,
        config
      );

      navigate("/admin/jobs");
    } catch (err) {
      if (handleAuthError(err)) return;

      alert(err.response?.data?.message || "Delete failed");
    }
  };

  if (loading) {
    return <p className="loading">Loading...</p>;
  }

  if (error) {
    return <p className="error">{error}</p>;
  }

  if (!job) {
    return <p className="error">Job not found</p>;
  }

  return (
    <div className="admin-view-page">
      <div className="view-top">
        <button onClick={() => navigate("/admin/jobs")}>
          Back
        </button>

        <button className="delete-btn" onClick={handleDelete}>
          Delete Job
        </button>
      </div>

      <div className="profile-card">
        <h2>{job.title}</h2>

        <p><strong>Department:</strong> {job.department}</p>
        <p><strong>Location:</strong> {job.location}</p>
        <p><strong>Job Type:</strong> {job.jobType}</p>
        <p><strong>Experience Level:</strong> {job.experienceLevel}</p>
        <p><strong>Salary:</strong> {job.salaryRange}</p>
        <p><strong>Status:</strong> {job.status}</p>
        <p><strong>Description:</strong> {job.description}</p>

        <h3>Recruiter</h3>
        <p>{job.recruiterId?.name}</p>
        <p>{job.recruiterId?.email}</p>
        <p>{job.recruiterId?.company}</p>

        <h3>Skills</h3>
        <div className="tag-wrap">
          {(job.skills || []).map((skill, index) => (
            <span key={index} className="tag">
              {skill}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

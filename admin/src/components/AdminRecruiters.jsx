import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./AdminList.css";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export default function AdminRecruiters() {
  const [recruiters, setRecruiters] = useState([]);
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

  // ================= FETCH RECRUITERS =================

  const fetchRecruiters = async () => {
    try {
      setLoading(true);
      setError("");

      if (!API_BASE) {
        throw new Error("API URL is not configured");
      }

      const headers = getAuthHeaders();

      if (!headers) return;

      const res = await axios.get(
        `${API_BASE}/api/admin/recruiters`,
        { headers }
      );

      setRecruiters(res.data.recruiters || []);

    } catch (err) {
      console.error(
        "Fetch recruiters error:",
        err.response?.data || err.message
      );

      if (handleAuthError(err)) return;

      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to load recruiters"
      );

    } finally {
      setLoading(false);
    }
  };

  // ================= DELETE RECRUITER =================

  const handleDelete = async (id) => {
    const ok = window.confirm("Delete this recruiter?");

    if (!ok) return;

    try {
      const headers = getAuthHeaders();

      if (!headers) return;

      await axios.delete(
        `${API_BASE}/api/admin/recruiters/${id}`,
        { headers }
      );

      setRecruiters((prev) =>
        prev.filter((item) => item._id !== id)
      );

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

  // ================= LOAD RECRUITERS =================

  useEffect(() => {
    fetchRecruiters();
  }, []);

  // ================= UI =================

  return (
    <div className="admin-list-page">

      <div className="top-bar">
        <h2>All Recruiters</h2>

        <button onClick={() => navigate("/admin/dashboard")}>
          Back
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {loading ? (
        <p>Loading recruiters...</p>
      ) : (
        <div className="list-grid">

          {recruiters.length === 0 ? (
            <p>No recruiters found.</p>
          ) : (
            recruiters.map((recruiter) => (
              <div className="list-card" key={recruiter._id}>

                <h3>{recruiter.name}</h3>

                <p>{recruiter.email}</p>

                <p>{recruiter.company}</p>

                <div className="card-actions">

                  <button
                    onClick={() =>
                      navigate(`/admin/recruiters/${recruiter._id}`)
                    }
                  >
                    View
                  </button>

                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(recruiter._id)}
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
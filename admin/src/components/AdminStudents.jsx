
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Search, X } from "lucide-react";
import "./AdminList.css";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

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
    if ([401, 403].includes(err.response?.status)) {
      localStorage.removeItem("adminToken");
      localStorage.removeItem("adminUser");
      localStorage.removeItem("adminRole");

      navigate("/admin/login", { replace: true });
      return true;
    }

    return false;
  };

  // ================= FETCH STUDENTS =================

  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError("");

      if (!API_BASE) {
        throw new Error("API URL is not configured");
      }

      const headers = getAuthHeaders();
      if (!headers) return;

      const res = await axios.get(
        `${API_BASE}/api/admin/students`,
        { headers }
      );

      setStudents(res.data.students || []);

    } catch (err) {
      console.error(
        "Fetch students error:",
        err.response?.data || err.message
      );

      if (handleAuthError(err)) return;

      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to load students"
      );

    } finally {
      setLoading(false);
    }
  };

  // ================= SEARCH STUDENTS =================

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return students;

    return students.filter((student) => {
      const name = String(student.name || "").toLowerCase();
      const email = String(student.email || "").toLowerCase();
      const mobile = String(
        student.phoneNumber ||
        student.mobileNumber ||
        student.phone ||
        ""
      ).toLowerCase();

      return (
        name.includes(query) ||
        email.includes(query) ||
        mobile.includes(query)
      );
    });
  }, [students, search]);

  // ================= DELETE STUDENT =================

  const handleDelete = async (id) => {
    const ok = window.confirm("Delete this student?");

    if (!ok) return;

    try {
      const headers = getAuthHeaders();
      if (!headers) return;

      await axios.delete(
        `${API_BASE}/api/admin/students/${id}`,
        { headers }
      );

      setStudents((prev) =>
        prev.filter((item) => item._id !== id)
      );

    } catch (err) {
      console.error(
        "Delete student error:",
        err.response?.data || err.message
      );

      if (handleAuthError(err)) return;

      alert(err.response?.data?.message || "Delete failed");
    }
  };

  // ================= LOAD STUDENTS =================

  useEffect(() => {
    fetchStudents();
  }, []);

  // ================= UI =================

  return (
    <div className="admin-list-page">

      <div className="top-bar">
        <h2>All Students ({students.length})</h2>

        <button onClick={() => navigate("/admin/dashboard")}>
          Back
        </button>
      </div>

      {/* SEARCH BAR */}

      <div className="admin-student-search">
        <Search size={20} />

        <input
          type="text"
          placeholder="Search by username, email or mobile number..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {search && (
          <button
            type="button"
            className="clear-search-btn"
            onClick={() => setSearch("")}
            aria-label="Clear search"
          >
            <X size={19} />
          </button>
        )}
      </div>

      {!loading && !error && (
        <p className="search-result-count">
          Showing {filteredStudents.length} of {students.length} students
        </p>
      )}

      {error && <p className="error">{error}</p>}

      {loading ? (
        <p>Loading students...</p>
      ) : (
        <div className="list-grid">

          {filteredStudents.length === 0 ? (
            <p className="no-students">
              {search
                ? `No students found matching "${search}".`
                : "No students found."}
            </p>
          ) : (
            filteredStudents.map((student) => (
              <div className="list-card" key={student._id}>

                <img
                  src={
                    student.avatar ||
                    "https://via.placeholder.com/100"
                  }
                  alt={student.name}
                />

                <h3>{student.name}</h3>

                <p>{student.email}</p>

                <p>
                  {student.phoneNumber ||
                    student.mobileNumber ||
                    student.phone ||
                    "No mobile number"}
                </p>

                <p>
                  {student.headline || "No headline"}
                </p>

                <div className="card-actions">

                  <button
                    onClick={() =>
                      navigate(`/admin/students/${student._id}`)
                    }
                  >
                    View
                  </button>

                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(student._id)}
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

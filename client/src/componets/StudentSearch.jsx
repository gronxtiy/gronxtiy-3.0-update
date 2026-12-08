import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  Search,
  X,
  UserPlus,
  Check,
  Trash2,
  Bell,
  UserCheck,
  UserMinus,
  ArrowLeft,
  MessageCircle,
} from "lucide-react";
import "./StudentSearch.css";

const API_BASE = import.meta.env.VITE_API_URL;

export default function StudentSearch({ setShowStudentSearch }) {
  const [query, setQuery] = useState("");
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);

  const [requestDrawerOpen, setRequestDrawerOpen] = useState(false);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [requestLoading, setRequestLoading] = useState(false);
  const [requestCount, setRequestCount] = useState(0);
  const [actionLoadingId, setActionLoadingId] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    fetchIncomingRequests();
  }, []);

  const filteredStudents = useMemo(() => students || [], [students]);

  const handleOpenMessage = (student) => {
    navigate("/student/conversations", {
      state: {
        openUserId: student._id,
        openUser: student,
      },
    });
  };

  const fetchStudents = async (searchText) => {
    const value = searchText.trim();

    if (!value) {
      setStudents([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const res = await axios.get(
        `${API_BASE}/api/student/search?query=${encodeURIComponent(value)}`,
        { withCredentials: true },
      );

      setStudents(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Search students error:", err);
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchIncomingRequests = async () => {
    try {
      setRequestLoading(true);

      const res = await axios.get(`${API_BASE}/api/student/requests/incoming`, {
        withCredentials: true,
      });

      const data = Array.isArray(res.data) ? res.data : [];
      setIncomingRequests(data);
      setRequestCount(data.length);
    } catch (err) {
      console.error("Fetch incoming requests error:", err);
    } finally {
      setRequestLoading(false);
    }
  };

  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem("gronxtiy_student_search_history")) ||
        []
      );
    } catch {
      return [];
    }
  });

  const handleSearch = (e) => {
    const value = e.target.value;
    setQuery(value);
    fetchStudents(value);
  };

  const clearSearch = () => {
    setQuery("");
    setStudents([]);
    setLoading(false);
  };

  const handleConnect = async (studentId) => {
    try {
      const res = await axios.post(
        `${API_BASE}/api/student/request/${studentId}`,
        {},
        { withCredentials: true },
      );

      setStudents((prev) =>
        prev.map((student) =>
          student._id === studentId
            ? { ...student, isRequested: true }
            : student,
        ),
      );

      alert(res.data.message || "Connection request sent");
    } catch (err) {
      console.error("Send request error:", err);
      alert(err.response?.data?.message || "Failed to send request");
    }
  };

  const handleRemoveConnection = async (studentId) => {
    try {
      const res = await axios.delete(
        `${API_BASE}/api/student/connection/${studentId}`,
        { withCredentials: true },
      );

      setStudents((prev) =>
        prev.map((student) =>
          student._id === studentId
            ? { ...student, isConnected: false, isRequested: false }
            : student,
        ),
      );

      alert(res.data.message || "Connection removed");
    } catch (err) {
      console.error("Remove connection error:", err);
      alert(err.response?.data?.message || "Failed to remove connection");
    }
  };

  const handleAcceptRequest = async (requestId, senderId) => {
    try {
      setActionLoadingId(requestId);

      const res = await axios.put(
        `${API_BASE}/api/student/request/accept/${requestId}`,
        {},
        { withCredentials: true },
      );

      setIncomingRequests((prev) =>
        prev.filter((item) => item._id !== requestId),
      );
      setRequestCount((prev) => Math.max(prev - 1, 0));

      setStudents((prev) =>
        prev.map((student) =>
          student._id === senderId
            ? { ...student, isConnected: true, isRequested: false }
            : student,
        ),
      );

      alert(res.data.message || "Request accepted");
    } catch (err) {
      console.error("Accept request error:", err);
      alert(err.response?.data?.message || "Failed to accept request");
    } finally {
      setActionLoadingId("");
    }
  };

  const handleRejectRequest = async (requestId) => {
    try {
      setActionLoadingId(requestId);

      const res = await axios.put(
        `${API_BASE}/api/student/request/reject/${requestId}`,
        {},
        { withCredentials: true },
      );

      setIncomingRequests((prev) =>
        prev.filter((item) => item._id !== requestId),
      );
      setRequestCount((prev) => Math.max(prev - 1, 0));

      alert(res.data.message || "Request rejected");
    } catch (err) {
      console.error("Reject request error:", err);
      alert(err.response?.data?.message || "Failed to reject request");
    } finally {
      setActionLoadingId("");
    }
  };
  const renderActionButton = (student) => {
    if (student.isConnected) {
      return (
        <button
          type="button"
          className="search-message-btn"
          onClick={() => handleOpenMessage(student)}
        >
          <MessageCircle size={16} />
          <span>Message</span>
        </button>
      );
    }

    if (student.isRequested) {
      return (
        <button className="search-requested-btn" disabled>
          <UserCheck size={16} />
          <span>Requested</span>
        </button>
      );
    }

    return (
      <button
        className="search-follow-btn"
        onClick={() => handleConnect(student._id)}
      >
        <UserPlus size={16} />
        <span>Connect</span>
      </button>
    );
  };

  const saveRecentSearch = (item) => {
    setRecentSearches((prev) => {
      const updated = [
        item,
        ...prev.filter((old) => old.key !== item.key),
      ].slice(0, 15);

      localStorage.setItem(
        "gronxtiy_student_search_history",
        JSON.stringify(updated),
      );

      return updated;
    });
  };

  // Save typed search
  const handleSearchSubmit = () => {
    const value = query.trim();
    if (!value) return;

    saveRecentSearch({
      key: `query-${value.toLowerCase()}`,
      type: "query",
      label: value,
    });

    fetchStudents(value);
  };

  // Remove individual history
  const removeRecentSearch = (key) => {
    setRecentSearches((prev) => {
      const updated = prev.filter((item) => item.key !== key);

      localStorage.setItem(
        "gronxtiy_student_search_history",
        JSON.stringify(updated),
      );

      return updated;
    });
  };

  // Clear all history
  const clearAllRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem("gronxtiy_student_search_history");
  };

  // Open recent search
  const openRecentSearch = (item) => {
    if (item.type === "student" && item.student) {
      navigate(`/student/profile/${item.student._id}`);
      return;
    }

    setQuery(item.label);
    fetchStudents(item.label);
  };

  // Save student profile in history
  const openStudentProfile = (student) => {
    saveRecentSearch({
      key: `student-${student._id}`,
      type: "student",
      label: student.name,
      student: {
        _id: student._id,
        name: student.name,
        headline: student.headline || "Student profile",
        profileImage: student.profileImage || student.avatar || "",
      },
    });

    navigate(`/student/profile/${student._id}`);
  };

  return (
    <>
      <div className="student-search-page">
        <div className="student-search-panel">
          <div className="student-search-topbar">
            <div className="mobile-student-search-header">
              {/* BACK */}
              <button
                type="button"
                className="mobile-search-back-btn"
                onClick={() => navigate(-1)}
              >
                <ArrowLeft size={20} />
              </button>

              {/* SEARCH */}
              <div className="mobile-search-row">
                <div className="search-box-wrap">
                  <Search size={18} className="search-box-icon" />

                  <input
                    type="text"
                    placeholder="Search"
                    value={query}
                    onChange={handleSearch}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleSearchSubmit();
                      }
                    }}
                    className="search-box-input"
                  />

                  {query && (
                    <button
                      type="button"
                      className="search-clear-btn"
                      onClick={clearSearch}
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              </div>

              {/* NOTIFICATION */}
              <button
                type="button"
                className="request-icon-btn"
                onClick={() => setRequestDrawerOpen(true)}
                title="Incoming requests"
              >
                <Bell size={20} />

                {requestCount > 0 && (
                  <span className="request-badge">
                    {requestCount > 99 ? "99+" : requestCount}
                  </span>
                )}
              </button>
            </div>
          </div>

         <div className="search-results-list">

  {/* RECENT SEARCHES */}
  {!query.trim() && (
    <div className="recent-searches-section">

      <div className="recent-searches-header">
        <h3>Recent</h3>

        {recentSearches.length > 0 && (
          <button
            type="button"
            className="clear-recent-btn"
            onClick={clearAllRecentSearches}
          >
            Clear all
          </button>
        )}
      </div>

      {recentSearches.length === 0 ? (
        <p className="search-state-text">
          No recent searches
        </p>
      ) : (
        recentSearches.map((item) => (
          <div className="recent-search-row" key={item.key}>

            <div
              className="recent-search-main"
              onClick={() => openRecentSearch(item)}
            >

              {item.type === "student" ? (
                <img
                  src={
                    item.student?.profileImage ||
                    "https://cdn-icons-png.flaticon.com/512/149/149071.png"
                  }
                  alt={item.label}
                  className="recent-search-avatar"
                />
              ) : (
                <div className="recent-search-icon">
                  <Search size={19} />
                </div>
              )}

              <div className="recent-search-info">
                <h4>{item.label}</h4>
                {item.type === "student" && (
                  <p>{item.student?.headline || "Student profile"}</p>
                )}
              </div>

            </div>

            <button
              type="button"
              className="remove-recent-btn"
              onClick={() => removeRecentSearch(item.key)}
              title="Remove from recent searches"
            >
              <X size={19} />
            </button>

          </div>
        ))
      )}

    </div>
  )}

  {/* SEARCH RESULTS */}
  {query.trim() && (
    <>
      {loading ? (
        <p className="search-state-text">
          Searching students...
        </p>
      ) : filteredStudents.length === 0 ? (
        <p className="search-state-text">
          No students found
        </p>
      ) : (
        filteredStudents.map((student) => (
          <div className="search-user-row" key={student._id}>

            <div
              className="search-user-main"
              onClick={() => openStudentProfile(student)}
            >
              <img
                src={
                  student.profileImage ||
                  student.avatar ||
                  "https://cdn-icons-png.flaticon.com/512/149/149071.png"
                }
                alt={student.name}
                className="search-user-avatar"
              />

              <div className="search-user-info">
                <h3>{student.name}</h3>
                <p>{student.headline || "Student profile"}</p>
                <span>{student.location || "Location not added"}</span>
              </div>
            </div>

            {renderActionButton(student)}

          </div>
        ))
      )}
    </>
  )}

</div>

























        </div>
      </div>

      <div
        className={`request-drawer-overlay ${
          requestDrawerOpen ? "drawer-open" : ""
        }`}
        onClick={() => setRequestDrawerOpen(false)}
      >
        <div
          className={`request-drawer ${requestDrawerOpen ? "drawer-open" : ""}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="request-drawer-header">
            <h3>Follow Requests</h3>
            <button
              type="button"
              className="request-drawer-close"
              onClick={() => setRequestDrawerOpen(false)}
            >
              <X size={22} />
            </button>
          </div>

          <div className="request-drawer-body">
            {requestLoading ? (
              <p className="drawer-state-text">Loading requests...</p>
            ) : incomingRequests.length === 0 ? (
              <p className="drawer-state-text">No incoming requests</p>
            ) : (
              incomingRequests.map((request) => {
                const sender = request.sender || {};
                const isLoading = actionLoadingId === request._id;

                return (
                  <div className="request-user-row" key={request._id}>
                    <div
                      className="request-user-main"
                      onClick={() => navigate(`/student/profile/${sender._id}`)}
                    >
                      <img
                        src={
                          sender.profileImage &&
                          sender.profileImage.trim() !== ""
                            ? sender.profileImage
                            : sender.avatar && sender.avatar.trim() !== ""
                              ? sender.avatar
                              : "https://cdn-icons-png.flaticon.com/512/149/149071.png"
                        }
                        alt={sender.name || "Student"}
                        className="request-user-avatar"
                      />

                      <div className="request-user-info">
                        <h4>{sender.name || "Student"}</h4>
                        <p>
                          {sender.headline || "requested to connect with you"}
                        </p>
                      </div>
                    </div>

                    <div className="request-action-buttons">
                      <button
                        type="button"
                        className="request-confirm-btn"
                        onClick={() =>
                          handleAcceptRequest(request._id, sender._id)
                        }
                        disabled={isLoading}
                      >
                        <Check size={16} />
                        <span>{isLoading ? "..." : "Accept"}</span>
                      </button>

                      <button
                        type="button"
                        className="request-delete-btn"
                        onClick={() => handleRejectRequest(request._id)}
                        disabled={isLoading}
                      >
                        <Trash2 size={16} />
                        <span>{isLoading ? "..." : "Reject"}</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </>
  );
}

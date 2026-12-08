
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Trash2, Image, Video, Award,
  FileText, Play, Images, User
} from "lucide-react";
import "./AdminView.css";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const getMediaUrl = (item) =>
  item?.videoUrl ||
  item?.imageUrl ||
  item?.mediaUrl ||
  item?.thumbnail ||
  item?.url ||
  item?.fileUrl ||
  "";

function MediaCard({ item, type = "post" }) {
  const video = Boolean(
    item?.videoUrl ||
    item?.mediaType === "video" ||
    item?.postType === "video"
  );

  const image = item?.imageUrl || item?.thumbnail ||
    item?.mediaUrl || item?.url || item?.fileUrl;

  return (
    <div className="admin-media-card">
      {video && (item.videoUrl || image) ? (
        <div className="admin-media-preview">
          <video
            src={item.videoUrl || image}
            poster={item.thumbnail || undefined}
            controls
            preload="metadata"
          />
        </div>
      ) : image ? (
        <img
          src={image}
          alt={item.title || type}
          className="admin-media-image"
          loading="lazy"
        />
      ) : (
        <div className="admin-media-placeholder">
          {type === "reel" ? <Play /> : <FileText />}
          <span>No media attached</span>
        </div>
      )}

      <div className="admin-media-info">
        <strong>
          {item.title || item.content || item.description ||
            item.name || type}
        </strong>

        {item.visibility && (
          <span className="admin-visibility">
            {item.visibility}
          </span>
        )}

        {item.createdAt && (
          <small>
            {new Date(item.createdAt).toLocaleDateString()}
          </small>
        )}

        {item.likes && (
          <small>Likes: {
            Array.isArray(item.likes)
              ? item.likes.length
              : item.likes
          }</small>
        )}
      </div>
    </div>
  );
}

export default function AdminStudentView() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("posts");

  const clearAdminSession = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
    localStorage.removeItem("adminRole");
  };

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

  const handleAuthError = (err) => {
    if ([401, 403].includes(err.response?.status)) {
      clearAdminSession();
      navigate("/admin/login", { replace: true });
      return true;
    }
    return false;
  };

  const fetchStudent = async () => {
    try {
      setLoading(true);
      setError("");

      if (!API_BASE) {
        throw new Error("API URL is not configured");
      }

      const headers = getAuthHeaders();
      if (!headers) return;

      const res = await axios.get(
        `${API_BASE}/api/admin/students/${id}`,
        { headers }
      );

      setStudent(res.data.student || null);
    } catch (err) {
      console.error("Fetch student error:", err.response?.data || err.message);

      if (handleAuthError(err)) return;

      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to load student"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this student and their account?")) return;

    try {
      const headers = getAuthHeaders();
      if (!headers) return;

      await axios.delete(
        `${API_BASE}/api/admin/students/${id}`,
        { headers }
      );

      navigate("/admin/students");
    } catch (err) {
      if (handleAuthError(err)) return;

      alert(err.response?.data?.message || "Delete failed");
    }
  };

  useEffect(() => {
    fetchStudent();
  }, [id]);

  // Normalize student content
  const posts = useMemo(() => {
    return (student?.postsContent || student?.posts || []).filter(
      item => item.postCategory !== "reel" && item.type !== "reel"
    );
  }, [student]);

  const reels = useMemo(() => {
    return (student?.reelsContent || student?.reels || []).filter(
      item => item.postCategory === "reel" ||
        item.type === "reel" ||
        item.videoUrl ||
        item.thumbnail
    );
  }, [student]);

  const achievements = student?.achievements || [];

  const statuses =
    student?.statusContent ||
    student?.statuses ||
    student?.status ||
    [];

  // Combined media gallery
  const allMedia = useMemo(() => {
    if (!student) return [];

    const profileMedia = [
      student.avatar && {
        imageUrl: student.avatar,
        title: "Profile Picture",
      },
      student.coverImage && {
        imageUrl: student.coverImage,
        title: "Cover Image",
      },
      student.introVideoUrl && {
        videoUrl: student.introVideoUrl,
        title: "Introduction Video",
      },
    ].filter(Boolean);

    const contentMedia = [
      ...posts,
      ...reels,
      ...statuses,
      ...achievements,
    ].filter(item => getMediaUrl(item));

    return [
      ...profileMedia,
      ...contentMedia,
    ];
  }, [student, posts, reels, statuses, achievements]);

  if (loading) {
    return <p className="loading">Loading student...</p>;
  }

  if (error) {
    return <p className="error">{error}</p>;
  }

  if (!student) {
    return <p className="error">Student not found.</p>;
  }

  return (
    <div className="admin-view-page">

      {/* TOP ACTIONS */}
      <div className="view-top">
        <button onClick={() => navigate("/admin/students")}>
          <ArrowLeft size={17} /> Back
        </button>

        <button className="delete-btn" onClick={handleDelete}>
          <Trash2 size={17} /> Delete Student
        </button>
      </div>

      {/* STUDENT PROFILE */}
      <div className="profile-card">

        <img
          className="profile-avatar"
          src={student.avatar || "https://via.placeholder.com/120"}
          alt={student.name || "Student"}
        />

        <h2>{student.name}</h2>
        <p>{student.email}</p>
        <p>{student.headline}</p>
        <p>{student.location}</p>
        <p>{student.about}</p>

        {/* PROFILE MEDIA */}
        <h3><User size={18} /> Profile Media</h3>

        <div className="admin-profile-media">
          {student.coverImage && (
            <MediaCard
              item={{
                imageUrl: student.coverImage,
                title: "Cover Image",
              }}
            />
          )}

          {student.introVideoUrl && (
            <MediaCard
              item={{
                videoUrl: student.introVideoUrl,
                title: "Introduction Video",
              }}
            />
          )}
        </div>

        {/* SKILLS */}
        <h3>Skills</h3>
        <div className="tag-wrap">
          {(student.skills || []).map((skill, index) => (
            <span key={index} className="tag">{skill}</span>
          ))}
        </div>

        {/* EDUCATION */}
        <h3>Education</h3>
        {(student.education || []).map((edu, index) => (
          <div key={index} className="info-box">
            <p><strong>School:</strong> {edu.school}</p>
            <p><strong>Degree:</strong> {edu.degree}</p>
            <p><strong>Period:</strong> {edu.period}</p>
          </div>
        ))}

        {/* EXPERIENCE */}
        <h3>Experience</h3>
        {(student.experience || []).map((exp, index) => (
          <div key={index} className="info-box">
            <p><strong>Role:</strong> {exp.role}</p>
            <p><strong>Company:</strong> {exp.company}</p>
            <p><strong>Period:</strong> {exp.period}</p>
            <p><strong>Description:</strong> {exp.description}</p>
          </div>
        ))}
      </div>

      {/* CONTENT STATISTICS */}
      <div className="admin-content-stats">
        <div><FileText /><strong>{posts.length}</strong><span>Posts</span></div>
        <div><Video /><strong>{reels.length}</strong><span>Reels</span></div>
        <div><Award /><strong>{achievements.length}</strong><span>Achievements</span></div>
        <div><Images /><strong>{allMedia.length}</strong><span>Media Files</span></div>
      </div>

      {/* CONTENT TABS */}
      <div className="admin-content-section">

        <div className="admin-content-tabs">
          <button
            className={activeTab === "posts" ? "active" : ""}
            onClick={() => setActiveTab("posts")}
          >
            <FileText size={17} /> Posts ({posts.length})
          </button>

          <button
            className={activeTab === "reels" ? "active" : ""}
            onClick={() => setActiveTab("reels")}
          >
            <Video size={17} /> Reels ({reels.length})
          </button>

          <button
            className={activeTab === "achievements" ? "active" : ""}
            onClick={() => setActiveTab("achievements")}
          >
            <Award size={17} /> Achievements ({achievements.length})
          </button>

          <button
            className={activeTab === "statuses" ? "active" : ""}
            onClick={() => setActiveTab("statuses")}
          >
            <Image size={17} /> Status ({statuses.length})
          </button>

          <button
            className={activeTab === "media" ? "active" : ""}
            onClick={() => setActiveTab("media")}
          >
            <Images size={17} /> All Media ({allMedia.length})
          </button>
        </div>

        {/* POSTS */}
        {activeTab === "posts" && (
          <div className="admin-media-grid">
            {posts.length ? posts.map((item, index) => (
              <MediaCard key={item._id || item.id || index} item={item} />
            )) : <p>No posts available.</p>}
          </div>
        )}

        {/* REELS */}
        {activeTab === "reels" && (
          <div className="admin-media-grid">
            {reels.length ? reels.map((item, index) => (
              <MediaCard
                key={item._id || item.reelId || item.id || index}
                item={item}
                type="reel"
              />
            )) : <p>No reels available.</p>}
          </div>
        )}

        {/* ACHIEVEMENTS */}
        {activeTab === "achievements" && (
          <div className="admin-media-grid">
            {achievements.length ? achievements.map((item, index) => (
              <div className="admin-media-card" key={item._id || index}>
                <MediaCard item={item} type="achievement" />
                <div className="admin-achievement-details">
                  {item.issuer && <p>Issuer: {item.issuer}</p>}
                  {item.date && <p>Date: {item.date}</p>}
                  {item.description && <p>{item.description}</p>}
                </div>
              </div>
            )) : <p>No achievements available.</p>}
          </div>
        )}

        {/* STATUS */}
        {activeTab === "statuses" && (
          <div className="admin-media-grid">
            {statuses.length ? statuses.map((item, index) => (
              <MediaCard key={item._id || item.id || index} item={item} type="status" />
            )) : <p>No status uploads available.</p>}
          </div>
        )}

        {/* ALL MEDIA */}
        {activeTab === "media" && (
          <div className="admin-media-grid">
            {allMedia.length ? allMedia.map((item, index) => (
              <MediaCard key={item._id || item.id || index} item={item} />
            )) : <p>No media available.</p>}
          </div>
        )}

      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import {
  Heart,
  MessageCircle,
  Repeat2,
  MoreHorizontal,
  Trash2,
  Send,
  X,
  Bookmark,
  Volume2,
  VolumeX,
  Search,
  Flag,
} from "lucide-react";
import "./StudentVideosPage.css";
import { useNavigate } from "react-router-dom";
import {
  FaWhatsapp,
  FaFacebookMessenger,
  FaFacebook,
  FaThreads,
  FaEnvelope,
} from "react-icons/fa6";
const API_BASE = import.meta.env.VITE_API_URL;

function formatCount(value) {
  const num = Number(value || 0);
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return `${num}`;
}

export default function StudentVideosPage() {
  const [reels, setReels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [menuOpenId, setMenuOpenId] = useState(null);

  const [commentReel, setCommentReel] = useState(null);
  const [newComment, setNewComment] = useState("");
  const [reelComments, setReelComments] = useState({});
  const [replyInputs, setReplyInputs] = useState({});
  const [replyText, setReplyText] = useState({});
  const [mutedMap, setMutedMap] = useState({});
  const [shareReel, setShareReel] = useState(null);
  const [shareSearch, setShareSearch] = useState("");
  const [selectedReelIndex, setSelectedReelIndex] = useState(null);
  const [activeReelIndex, setActiveReelIndex] = useState(null);

  const [shareUsers, setShareUsers] = useState([]);

  const [mobileReelSearch, setMobileReelSearch] = useState("");
  const [authorProfiles, setAuthorProfiles] = useState({});

  const [shareLoading, setShareLoading] = useState(false);

  const getReelAuthorId = (reel) => {
    const candidates = [
      reel.authorId,
      reel.userId,
      reel.user,
      reel.author,
      reel.studentId,
    ];

    for (const candidate of candidates) {
      const id =
        candidate && typeof candidate === "object"
          ? candidate._id || candidate.id
          : candidate;

      if (typeof id === "string" && /^[a-f\d]{24}$/i.test(id)) {
        return id;
      }
    }

    return null;
  };

  useEffect(() => {
    if (!reels.length) return;

    let cancelled = false;

    const loadAuthorProfiles = async () => {
      const ids = [...new Set(reels.map(getReelAuthorId).filter(Boolean))];

      const results = await Promise.all(
        ids.map(async (id) => {
          try {
            const res = await fetch(`${API_BASE}/api/student/profile/${id}`, {
              credentials: "include",
              headers: {
                Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
              },
            });

            if (!res.ok) {
              console.error("Could not load student profile:", id, res.status);
              return null;
            }

            const data = await res.json();

            return {
              id,
              profile: data.profile || data,
            };
          } catch (error) {
            console.error("Profile fetch error:", id, error);
            return null;
          }
        }),
      );

      if (cancelled) return;

      setAuthorProfiles((prev) => {
        const updated = { ...prev };

        results.forEach((item) => {
          if (item) updated[item.id] = item.profile;
        });

        return updated;
      });
    };

    loadAuthorProfiles();

    return () => {
      cancelled = true;
    };
  }, [reels]);

  useEffect(() => {
    if (!shareReel) return;

    let cancelled = false;

    const fetchShareConnections = async () => {
      try {
        setShareLoading(true);

        const res = await fetch(`${API_BASE}/api/student/connections`, {
          credentials: "include",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
          },
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || "Failed to fetch connections");
        }

        if (!cancelled) {
          setShareUsers(Array.isArray(data) ? data : []);
        }

        console.log("Share connections:", data);
      } catch (error) {
        console.error("Fetch share connections error:", error);

        if (!cancelled) {
          setShareUsers([]);
        }
      } finally {
        if (!cancelled) {
          setShareLoading(false);
        }
      }
    };

    fetchShareConnections();

    return () => {
      cancelled = true;
    };
  }, [shareReel]);

  const videoRefs = useRef({});
  const stageRefs = useRef({});
  const navigate = useNavigate();

  const fetchReels = async () => {
    try {
      setLoading(true);

      const res = await fetch(`${API_BASE}/api/student/reels`, {
        credentials: "include",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const rawText = await res.text();
      let data = [];

      try {
        data = rawText ? JSON.parse(rawText) : [];
      } catch (err) {
        console.error("Reels response is not valid JSON:", rawText);
        return;
      }

      if (!res.ok) {
        console.error(data.message || "Failed to fetch reels");
        return;
      }

      setReels(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Fetch reels error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReels();
  }, []);

  useEffect(() => {
    if (selectedReelIndex === null) return;

    const stages = document.querySelectorAll(".reel-stage");

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleStages = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (!visibleStages.length) return;

        const activeIndex = Number(visibleStages[0].target.dataset.index);

        if (!Number.isInteger(activeIndex)) return;

        setActiveReelIndex(activeIndex);

        reels.forEach((reel, index) => {
          const video = videoRefs.current[reel._id];

          if (!video) return;

          if (index === activeIndex) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      {
        threshold: [0.3, 0.5, 0.7, 0.9],
      },
    );

    stages.forEach((stage) => observer.observe(stage));

    return () => observer.disconnect();
  }, [reels, selectedReelIndex]);

  const toggleMute = (reelId) => {
    const video = videoRefs.current[reelId];
    if (!video) return;

    video.muted = !video.muted;
    setMutedMap((prev) => ({
      ...prev,
      [reelId]: video.muted,
    }));
  };

  const togglePlayPause = (reelId) => {
    const video = videoRefs.current[reelId];
    if (!video) return;

    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const toggleLike = async (reelId) => {
    try {
      const res = await fetch(`${API_BASE}/api/student/posts/${reelId}/like`, {
        method: "PUT",
        credentials: "include",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const rawText = await res.text();
      let data = {};

      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch (err) {
        console.error("Like reel response invalid:", rawText);
        return;
      }

      if (!res.ok) {
        console.error(data.message || "Failed to like reel");
        return;
      }

      setReels((prev) =>
        prev.map((reel) =>
          reel._id === reelId
            ? {
                ...reel,
                isLiked: data.isLiked,
                likesCount: data.likesCount ?? reel.likesCount ?? 0,
              }
            : reel,
        ),
      );
    } catch (error) {
      console.error("Like reel error:", error);
    }
  };
  const toggleSave = async (reelId) => {
    try {
      const res = await fetch(`${API_BASE}/api/student/posts/${reelId}/save`, {
        method: "PUT",
        credentials: "include",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const rawText = await res.text();
      let data = {};

      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch (err) {
        console.error("Save response invalid:", rawText);
        return;
      }

      if (!res.ok) {
        console.error(data.message || "Failed to save reel");
        return;
      }

      setReels((prev) =>
        prev.map((reel) =>
          reel._id === reelId
            ? {
                ...reel,
                isSaved: data.isSaved,
              }
            : reel,
        ),
      );
    } catch (error) {
      console.error("Save reel error:", error);
    }
  };

  /*const deleteReel = async (reelId) => {
    const confirmed = window.confirm("Do you want to delete this reel?");
    if (!confirmed) return;

    try {
      const res = await fetch(`${API_BASE}/api/student/reels/${reelId}`, {
        method: "DELETE",
        credentials: "include",

        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const rawText = await res.text();
      let data = {};

      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch (err) {
        console.error("Delete reel response invalid:", rawText);
        return;
      }

      if (!res.ok) {
        alert(data.message || "Failed to delete reel");
        return;
      }

      setReels((prev) => prev.filter((reel) => reel._id !== reelId));
      setMenuOpenId(null);
    } catch (error) {
      console.error("Delete reel error:", error);
      alert("Something went wrong");
    }
  };*/

  useEffect(() => {
    if (selectedReelIndex === null) return;

    const frame = requestAnimationFrame(() => {
      const selectedStage = stageRefs.current[selectedReelIndex];

      if (selectedStage) {
        selectedStage.scrollIntoView({
          behavior: "auto",
          block: "start",
        });
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [selectedReelIndex]);

  const handleReportReel = (reel) => {
    const authorId = getReelAuthorId(reel);

    if (!authorId) {
      alert("Reel author ID not found.");
      return;
    }

    setMenuOpenId(null);

    navigate("/student/report-user", {
      state: {
        reportedUserId: authorId,
        reportedUserName:
          authorProfiles[authorId]?.name ||
          reel.authorName ||
          reel.author?.name ||
          reel.user?.name ||
          "User",

        // Important: this is a reel, not a post
        reportType: "reel",
        reportedReelId: reel._id,
        reportedReelContent: reel.content || "",
      },
    });
  };

  const reportReel = async (reel) => {
    const reason = window.prompt(
      "Why are you reporting this reel?\n\n" +
        "1. Spam\n" +
        "2. Inappropriate content\n" +
        "3. Harassment\n" +
        "4. False information\n" +
        "5. Other",
    );

    if (!reason || !reason.trim()) return;

    try {
      const res = await fetch(
        `${API_BASE}/api/student/reels/${reel._id}/report`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
          },
          body: JSON.stringify({
            reason: reason.trim(),
          }),
        },
      );

      const rawText = await res.text();
      let data = {};

      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          "Invalid server response. Check the backend report route.",
        );
      }

      if (!res.ok) {
        throw new Error(data.message || "Failed to report reel.");
      }

      alert(data.message || "Reel reported successfully.");
      setMenuOpenId(null);
    } catch (error) {
      console.error("Report reel error:", error);
      alert(error.message || "Failed to report reel.");
    }
  };

  const openComments = (reel) => {
    setReelComments((prev) => ({
      ...prev,
      [reel._id]: reel.comments || [],
    }));
    setCommentReel(reel);
  };

  const addComment = async () => {
    if (!newComment.trim() || !commentReel) return;

    try {
      const res = await fetch(
        `${API_BASE}/api/student/posts/${commentReel._id}/comments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          credentials: "include",
          body: JSON.stringify({ text: newComment.trim() }),
        },
      );

      const rawText = await res.text();
      let data = {};

      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch (err) {
        console.error("Comment response invalid:", rawText);
        return;
      }

      if (!res.ok) {
        console.error(data.message || "Failed to add comment");
        return;
      }

      setReelComments((prev) => ({
        ...prev,
        [commentReel._id]: data.comments || [],
      }));

      setReels((prev) =>
        prev.map((reel) =>
          reel._id === commentReel._id
            ? {
                ...reel,
                comments: data.comments || [],
                commentsCount: data.comments?.length || 0,
              }
            : reel,
        ),
      );

      setNewComment("");
    } catch (error) {
      console.error("Add comment error:", error);
    }
  };

  const toggleCommentLike = async (reelId, commentId) => {
    try {
      const res = await fetch(
        `${API_BASE}/api/student/posts/${reelId}/comments/${commentId}/like`,
        {
          method: "PUT",
          credentials: "include",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );

      const rawText = await res.text();
      let data = {};

      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch (err) {
        console.error("Comment like response invalid:", rawText);
        return;
      }

      if (!res.ok) {
        console.error(data.message || "Failed to like comment");
        return;
      }

      const updatedComments =
        data.comments ||
        reelComments[reelId]?.map((comment) =>
          comment._id === commentId
            ? {
                ...comment,
                likes: data.likes || comment.likes || [],
              }
            : comment,
        ) ||
        [];

      setReelComments((prev) => ({
        ...prev,
        [reelId]: updatedComments,
      }));
    } catch (error) {
      console.error("Comment like error:", error);
    }
  };

  const toggleReplyInput = (commentId) => {
    setReplyInputs((prev) => ({
      ...prev,
      [commentId]: !prev[commentId],
    }));
  };

  const addReply = async (reelId, commentId) => {
    const text = replyText[commentId]?.trim();
    if (!text) return;

    try {
      const res = await fetch(
        `${API_BASE}/api/student/posts/${reelId}/comments/${commentId}/replies`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          credentials: "include",
          body: JSON.stringify({ text }),
        },
      );

      const rawText = await res.text();
      let data = {};

      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch (err) {
        console.error("Reply response invalid:", rawText);
        return;
      }

      if (!res.ok) {
        console.error(data.message || "Failed to add reply");
        return;
      }

      setReelComments((prev) => ({
        ...prev,
        [reelId]: data.comments || [],
      }));

      setReplyText((prev) => ({
        ...prev,
        [commentId]: "",
      }));

      setReplyInputs((prev) => ({
        ...prev,
        [commentId]: false,
      }));
    } catch (error) {
      console.error("Reply error:", error);
    }
  };

  const currentComments = commentReel
    ? reelComments[commentReel._id] || []
    : [];

  if (loading) {
    return <div className="reels-loading">Loading reels...</div>;
  }

  if (!reels.length) {
    return <div className="reels-loading">No reels found.</div>;
  }

  const filteredShareUsers = shareUsers.filter((person) => {
    const text = shareSearch.trim().toLowerCase();

    return (
      (person.name || "").toLowerCase().includes(text) ||
      (person.headline || "").toLowerCase().includes(text) ||
      (person.location || "").toLowerCase().includes(text)
    );
  });

  const handleCopyLink = async (reel) => {
    const reelLink = `${window.location.origin}/student/reel/${reel._id}`;
    try {
      await navigator.clipboard.writeText(reelLink);
      alert("Link copied");
    } catch (error) {
      console.error("Copy failed:", error);
    }
  };

  const handleShareToUser = async (user, reel) => {
    const receiverId = user?._id || user?.id;
    const reelId = reel?._id || reel?.id;

    if (!receiverId || !reelId) {
      alert("Receiver ID or reel ID is missing.");
      return;
    }

    if (shareLoading) return;

    try {
      setShareLoading(true);

      const token = localStorage.getItem("token");

      const res = await fetch(`${API_BASE}/api/student/share/reel`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          receiverId,
          reelId,
        }),
      });

      // Safely parse the response, even if the server returns HTML.
      const rawText = await res.text();
      let data = {};

      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        console.error("Share reel returned a non-JSON response:", rawText);
        throw new Error(
          `Server returned an invalid response (HTTP ${res.status}). Check your API URL and backend route.`,
        );
      }

      if (!res.ok) {
        throw new Error(data.message || "Failed to share reel.");
      }

      console.log("Reel shared successfully:", {
        conversationId: data.conversationId,
        chatMessage: data.chatMessage,
      });

      alert(data.message || "Reel shared successfully!");

      setShareReel(null);
      setShareSearch("");
    } catch (error) {
      console.error("Share reel error:", error);
      alert(error.message || "Failed to share reel.");
    } finally {
      setShareLoading(false);
    }
  };

  const handleExternalShare = (type, reel) => {
    const reelLink = `${window.location.origin}/student/reel/${reel._id}`;
    const text = encodeURIComponent(reel.content || "Check this reel");

    if (type === "whatsapp") {
      window.open(
        `https://wa.me/?text=${text}%20${encodeURIComponent(reelLink)}`,
        "_blank",
      );
    } else if (type === "facebook") {
      window.open(
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(reelLink)}`,
        "_blank",
      );
    } else if (type === "messenger") {
      alert("Messenger share can be connected later");
    } else if (type === "email") {
      window.location.href = `mailto:?subject=Check this reel&body=${text}%20${reelLink}`;
    } else if (type === "threads") {
      alert("Threads share can be connected later");
    } else if (type === "x") {
      window.open(
        `https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(reelLink)}`,
        "_blank",
      );
    }
  };

  const sendFollowRequest = async (receiverId) => {
    try {
      const res = await fetch(`${API_BASE}/api/student/request/${receiverId}`, {
        method: "POST",
        credentials: "include",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Failed to send request");
        return;
      }

      alert(data.message || "Request sent successfully");
    } catch (error) {
      console.error("Follow request error:", error);
      alert("Something went wrong");
    }
  };

  const openReel = (index) => {
    setSelectedReelIndex(index);
    setActiveReelIndex(index);
    setMenuOpenId(null);
  };

  const closeReel = () => {
    setSelectedReelIndex(null);
    setActiveReelIndex(null);

    Object.values(videoRefs.current).forEach((video) => {
      video?.pause();
    });
  };

  return (
    <div className="reels-page-wrapper">
      {/* MOBILE REELS SEARCH */}
      {selectedReelIndex === null && (
        <div
          className="mobile-reel-search"
          onClick={() => navigate("/student/search")}
        >
          <Search size={18} />
          <span>Search</span>
        </div>
      )}

      {/* =====================================================
        REELS GRID - INITIAL SCREEN
    ===================================================== */}
      {/* REELS GRID - INITIAL SCREEN */}
      {selectedReelIndex === null && (
        <div className="reels-grid-page">
          {reels.map((reel, index) => (
            <button
              type="button"
              className="reel-grid-item"
              key={reel._id}
              onClick={() => openReel(index)}
              aria-label="Open reel"
            >
              {reel.videoUrl ? (
                <video
                  src={reel.videoUrl}
                  className="reel-grid-media"
                  muted
                  playsInline
                  preload="metadata"
                />
              ) : reel.imageUrl ? (
                <img
                  src={reel.imageUrl}
                  alt="Reel"
                  className="reel-grid-media"
                />
              ) : (
                <div className="reel-grid-no-media" />
              )}
            </button>
          ))}
        </div>
      )}

      {/* =====================================================
        FULL SCREEN REEL - AFTER CLICK
    ===================================================== */}
      {selectedReelIndex !== null && (
        <div className="reel-viewer-page">
          {/* Back button */}
          <button
            type="button"
            className="reel-viewer-close"
            onClick={closeReel}
          >
            <X size={24} />
          </button>

          <div className="reels-feed-page">
            {reels.map((reel, index) => (
              <section
                className="reel-stage"
                key={reel._id}
                data-index={index}
                ref={(el) => {
                  stageRefs.current[index] = el;
                }}
              >
                {" "}
                <div className="reel-phone-frame">
                  <div className="reel-video-wrapper">
                    {reel.videoUrl ? (
                      <video
                        ref={(el) => {
                          if (el) {
                            videoRefs.current[reel._id] = el;
                          }
                        }}
                        data-id={reel._id}
                        className="reel-full-video"
                        playsInline
                        loop
                        muted={mutedMap[reel._id] ?? true}
                        autoPlay={index === selectedReelIndex}
                        onClick={() => togglePlayPause(reel._id)}
                      >
                        <source src={reel.videoUrl} type="video/mp4" />
                      </video>
                    ) : reel.imageUrl ? (
                      <img
                        src={reel.imageUrl}
                        alt="reel"
                        className="reel-full-video"
                      />
                    ) : (
                      <div className="reel-no-media">No media</div>
                    )}

                    {/* TOP BAR */}
                    <div className="reel-top-bar">
                      {reel.videoUrl ? (
                        <button
                          type="button"
                          className="sound-toggle-btn"
                          onClick={() => toggleMute(reel._id)}
                        >
                          {(mutedMap[reel._id] ?? true) ? (
                            <VolumeX size={17} />
                          ) : (
                            <Volume2 size={17} />
                          )}
                        </button>
                      ) : (
                        <div />
                      )}

                      <button
                        type="button"
                        className="reel-top-icon"
                        onClick={() =>
                          setMenuOpenId(
                            menuOpenId === reel._id ? null : reel._id,
                          )
                        }
                      >
                        <MoreHorizontal size={20} />
                      </button>

                      {menuOpenId === reel._id && (
                        <div className="reel-top-dropdown">
                          <button
                            type="button"
                            onClick={() => handleReportReel(reel)}
                          >
                            <Flag size={16} />
                            <span>Report</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* RIGHT ACTIONS */}
                    <div className="reel-right-actions">
                      <button
                        className={`reel-side-action ${
                          reel.isLiked ? "active" : ""
                        }`}
                        onClick={() => toggleLike(reel._id)}
                      >
                        <Heart
                          fill={reel.isLiked ? "#ff3040" : "none"}
                          size={30}
                        />

                        <span>
                          {formatCount(
                            reel.likes?.length || reel.likesCount || 0,
                          )}
                        </span>
                      </button>

                      <button
                        className="reel-side-action"
                        onClick={() => openComments(reel)}
                      >
                        <MessageCircle size={30} />

                        <span>{formatCount(reel.commentsCount || 0)}</span>
                      </button>

                      <button
                        className="reel-side-action"
                        onClick={() => setShareReel(reel)}
                      >
                        <Send size={28} />
                      </button>

                      <button
                        className={`reel-side-action ${
                          reel.isSaved ? "saved" : ""
                        }`}
                        onClick={() => toggleSave(reel._id)}
                      >
                        <Bookmark size={28} />
                      </button>
                    </div>

                    {/* BOTTOM USER INFO */}
                    {/* BOTTOM USER INFO */}
                    <div className="reel-bottom-overlay">
                      {(() => {
                        const authorId = getReelAuthorId(reel);
                        const profile = authorId
                          ? authorProfiles[authorId]
                          : null;

                        const name =
                          profile?.name ||
                          reel.authorName ||
                          (typeof reel.author === "string"
                            ? reel.author
                            : "") ||
                          reel.author?.name ||
                          reel.user?.name ||
                          reel.authorId?.name ||
                          "Student";

                        const avatar =
  profile?.profileImage ||
  profile?.avatarUrl ||
  profile?.avatar ||
  profile?.profilePicture ||
  profile?.profilePic ||
  profile?.profilePhoto ||
  profile?.photoURL ||
  profile?.imageUrl ||
  profile?.photo ||
  profile?.image ||
  reel.profileImage ||
  reel.avatar ||
  reel.author?.profileImage ||
  reel.author?.avatar ||
  reel.user?.profileImage ||
  reel.user?.avatar ||
  "";

                        return (
                          <div className="reel-bottom-top-row">
                            <div
                              className="reel-profile-click"
                              onClick={() => {
                                if (!authorId) {
                                  console.error("Missing author ID:", reel);
                                  alert("Student profile ID is missing.");
                                  return;
                                }

                                navigate(`/student/profile/${authorId}`);
                              }}
                            >
                             {avatar ? (
  <img
    src={avatar}
    alt={name || "User"}
    className="reel-user-avatar"
    onError={(e) => {
      e.currentTarget.style.display = "none";
      e.currentTarget.nextElementSibling.style.display = "flex";
    }}
  />
) : null}

<div
  className="reel-user-avatar reel-user-avatar-fallback"
  style={{ display: avatar ? "none" : "flex" }}
>
  {name?.trim()?.charAt(0)?.toUpperCase() || "P"}
</div>

                              <div className="reel-middle-meta">
                                <h4>{name}</h4>
                                <div className="reel-tag-row">
                                  <span className="reel-tag-text">
                                    <p>{reel.content || ""}</p>
                                  </span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              className="reel-follow-btn"
                              disabled={!authorId}
                              onClick={() => sendFollowRequest(authorId)}
                            >
                              Follow
                            </button>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              </section>
            ))}
          </div>

          {/* =================================================
            COMMENTS
        ================================================= */}

          {commentReel && (
            <div className="commentPopup" onClick={() => setCommentReel(null)}>
              <div className="commentBox" onClick={(e) => e.stopPropagation()}>
                <div className="commentHeader">
                  <h3>Comments</h3>

                  <button
                    type="button"
                    className="iconOnlyBtn"
                    onClick={() => setCommentReel(null)}
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="commentCountText">
                  {currentComments.length} comments
                </div>

                <div className="commentInputBox">
                  <input
                    type="text"
                    placeholder="Write a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addComment()}
                  />

                  <button type="button" onClick={addComment}>
                    <Send size={18} />
                  </button>
                </div>

                <div className="commentList">
                  {currentComments.length === 0 ? (
                    <div className="noComments">No comments yet.</div>
                  ) : (
                    currentComments.map((comment) => (
                      <div className="commentCard" key={comment._id}>
                        <div className="commentTop">
                          <img
                            src={
                              comment.profileImage ||
                              "https://i.pravatar.cc/150?img=10"
                            }
                            alt="comment user"
                            className="commentAvatar"
                          />

                          <div className="commentContentBox">
                            <div className="commentMeta">
                              <div>
                                <h4>
                                  {comment.name || comment.userName || "User"}
                                </h4>

                                <span>
                                  {comment.createdAt
                                    ? new Date(
                                        comment.createdAt,
                                      ).toLocaleString()
                                    : "Now"}
                                </span>
                              </div>

                              <button
                                type="button"
                                className="commentLikeBtn"
                                onClick={() =>
                                  toggleCommentLike(
                                    commentReel._id,
                                    comment._id,
                                  )
                                }
                              >
                                <Heart size={16} />

                                <span>{comment.likes?.length || 0}</span>
                              </button>
                            </div>

                            <p>{comment.text}</p>

                            <button
                              type="button"
                              className="replyToggleBtn"
                              onClick={() => toggleReplyInput(comment._id)}
                            >
                              Reply
                            </button>

                            {replyInputs[comment._id] && (
                              <div className="replyInputBox">
                                <input
                                  type="text"
                                  placeholder="Write a reply..."
                                  value={replyText[comment._id] || ""}
                                  onChange={(e) =>
                                    setReplyText((prev) => ({
                                      ...prev,
                                      [comment._id]: e.target.value,
                                    }))
                                  }
                                  onKeyDown={(e) =>
                                    e.key === "Enter" &&
                                    addReply(commentReel._id, comment._id)
                                  }
                                />

                                <button
                                  type="button"
                                  onClick={() =>
                                    addReply(commentReel._id, comment._id)
                                  }
                                >
                                  <Send size={16} />
                                </button>
                              </div>
                            )}

                            {comment.replies?.length > 0 && (
                              <div className="replyList">
                                {comment.replies.map((reply, index) => (
                                  <div
                                    className="replyCard"
                                    key={reply._id || index}
                                  >
                                    <img
                                      src={
                                        reply.profileImage ||
                                        "https://i.pravatar.cc/150?img=14"
                                      }
                                      alt="reply user"
                                      className="replyAvatar"
                                    />

                                    <div className="replyBody">
                                      <h5>{reply.name || "User"}</h5>

                                      <p>{reply.text}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* =================================================
            SHARE POPUP
        ================================================= */}

          {shareReel && (
            <div
              className="sharePopupOverlay"
              onClick={() => setShareReel(null)}
            >
              <div
                className="sharePopupBox"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="sharePopupHeader">
                  <button
                    type="button"
                    className="shareCloseBtn"
                    onClick={() => setShareReel(null)}
                  >
                    <X size={28} />
                  </button>

                  <h3>Share</h3>

                  <div style={{ width: "28px" }} />
                </div>

                <div className="shareSearchBox">
                  <Search size={18} />

                  <input
                    type="text"
                    placeholder="Search"
                    value={shareSearch}
                    onChange={(e) => setShareSearch(e.target.value)}
                  />
                </div>

                <div className="shareUsersGrid">
                  {shareLoading ? (
                    <p className="shareEmptyMessage">Loading connections...</p>
                  ) : filteredShareUsers.length === 0 ? (
                    <p className="shareEmptyMessage">No connections found</p>
                  ) : (
                    filteredShareUsers.map((person) => (
                      <button
                        key={person._id}
                        type="button"
                        className="shareUserCard"
                        disabled={shareLoading}
                        onClick={() => handleShareToUser(person, shareReel)}
                      >
                        <img
                          src={
                            person.profileImage?.trim()
                              ? person.profileImage
                              : person.avatar?.trim()
                                ? person.avatar
                                : "https://cdn-icons-png.flaticon.com/512/149/149071.png"
                          }
                          alt={person.name || "Student"}
                        />

                        <span>{person.name || "Student"}</span>
                        <small>{shareLoading ? "Sending..." : "Send"}</small>
                      </button>
                    ))
                  )}
                </div>

                <div className="shareBottomBar">
                  {/* Copy Link */}
                  <button
                    type="button"
                    className="shareBottomAction"
                    onClick={() => handleCopyLink(shareReel)}
                  >
                    <div className="shareBottomIcon">🔗</div>
                    <span>Copy link</span>
                  </button>

                  {/* Facebook */}
                  <button
                    type="button"
                    className="shareBottomAction"
                    onClick={() => handleExternalShare("facebook", shareReel)}
                  >
                    <div className="shareBottomIcon">
                      <FaFacebook size={24} color="#1877F2" />
                    </div>
                    <span>Facebook</span>
                  </button>

                  {/* Messenger */}
                  <button
                    type="button"
                    className="shareBottomAction"
                    onClick={() => handleExternalShare("messenger", shareReel)}
                  >
                    <div className="shareBottomIcon">
                      <FaFacebookMessenger size={24} color="#0084FF" />
                    </div>
                    <span>Messenger</span>
                  </button>

                  {/* WhatsApp */}
                  <button
                    type="button"
                    className="shareBottomAction"
                    onClick={() => handleExternalShare("whatsapp", shareReel)}
                  >
                    <div className="shareBottomIcon">
                      <FaWhatsapp size={24} color="#25D366" />
                    </div>
                    <span>WhatsApp</span>
                  </button>

                  {/* Message */}
                  <button
                    type="button"
                    className="shareBottomAction"
                    onClick={() => handleExternalShare("message", shareReel)}
                  >
                    <div className="shareBottomIcon">
                      <FaFacebookMessenger size={24} color="#0084FF" />
                    </div>
                    <span>Message</span>
                  </button>

                  {/* Threads */}
                  <button
                    type="button"
                    className="shareBottomAction"
                    onClick={() => handleExternalShare("threads", shareReel)}
                  >
                    <div className="shareBottomIcon">
                      <FaThreads size={24} />
                    </div>
                    <span>Threads</span>
                  </button>

                  {/* Email */}
                  <button
                    type="button"
                    className="shareBottomAction"
                    onClick={() => handleExternalShare("email", shareReel)}
                  >
                    <div className="shareBottomIcon">
                      <FaEnvelope size={24} color="#EA4335" />
                    </div>
                    <span>Email</span>
                  </button>

                  {/* X */}
                  <button
                    type="button"
                    className="shareBottomAction"
                    onClick={() => handleExternalShare("x", shareReel)}
                  >
                    <div className="shareBottomIcon">𝕏</div>
                    <span>X</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

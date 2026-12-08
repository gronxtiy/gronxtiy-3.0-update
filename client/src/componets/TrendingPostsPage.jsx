
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import "./TrendingPostsPage.css";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export default function TrendingPostsPage() {
  const { tag } = useParams();
  const navigate = useNavigate();

  const [posts, setPosts] = useState([]);
  const [totalPosts, setTotalPosts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchPosts = async () => {
      try {
        setLoading(true);
        setError("");
        setPosts([]);
        setTotalPosts(0);

        if (!API_BASE) {
          throw new Error("API URL is not configured.");
        }

        if (!tag) {
          throw new Error("Hashtag is missing.");
        }

        const response = await fetch(
          `${API_BASE}/api/student/posts/hashtag/${encodeURIComponent(tag)}`,
          {
            method: "GET",
            credentials: "include",
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }

        const data = await response.json();

        let postList = [];
        let count = 0;

        if (Array.isArray(data)) {
          postList = data;
          count = data.length;
        } else if (data && typeof data === "object") {
          postList = Array.isArray(data.posts) ? data.posts : [];
          count = Number(data.totalPosts ?? postList.length);
        } else {
          throw new Error("Invalid response from server.");
        }

        setPosts(postList.filter(Boolean));
        setTotalPosts(Number.isFinite(count) ? count : postList.length);

      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("Trending posts error:", err);
        setError(err.message || "Unable to load trending posts.");

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchPosts();

    return () => controller.abort();
  }, [tag]);

  const openStudentProfile = (post) => {
    if (!post?.userId) return;

    const profileId =
      typeof post.userId === "object"
        ? post.userId?._id
        : post.userId;

    if (!profileId) return;

    navigate(`/student/profile/${profileId}`);
  };

  return (
    <div className="trendingPageWrapper">
      <div className="trendingPage">

        <div className="trendingHeader">
          <h2>#{tag}</h2>
          <p>{totalPosts} Posts</p>
        </div>

        {loading ? (
          <div className="noPosts">
            Loading trending posts...
          </div>
        ) : error ? (
          <div className="noPosts">
            <p>{error}</p>
            <button onClick={() => window.location.reload()}>
              Retry
            </button>
          </div>
        ) : posts.length === 0 ? (
          <div className="noPosts">
            No posts found.
          </div>
        ) : (
          posts.map((post, index) => (
            <div
              className="trendingPostCard"
              key={post._id || index}
            >

              <div className="postHeader">
                <img
                  src={
                    post.profileImage ||
                    "https://i.pravatar.cc/150?img=8"
                  }
                  alt=""
                  className="profileImage clickableProfile"
                  onClick={() => openStudentProfile(post)}
                  onError={(e) => {
                    e.currentTarget.src =
                      "https://i.pravatar.cc/150?img=8";
                  }}
                />

                <div
                  className="userDetails clickableProfile"
                  onClick={() => openStudentProfile(post)}
                >
                  <h4>{post.author || "Student"}</h4>
                  <span>
                    {post.createdAt &&
                    !Number.isNaN(new Date(post.createdAt).getTime())
                      ? new Date(post.createdAt).toLocaleString()
                      : ""}
                  </span>
                </div>
              </div>

              <div className="postContent">
                {post.content || ""}
              </div>

              {post.imageUrl && (
                <img
                  src={post.imageUrl}
                  alt="Post"
                  className="postImage"
                  loading="lazy"
                />
              )}

              {post.videoUrl && (
                <video
                  controls
                  playsInline
                  className="postVideo"
                >
                  <source
                    src={post.videoUrl}
                    type="video/mp4"
                  />
                  Your device cannot play this video.
                </video>
              )}

              <div className="postFooter">
                <span>
                  ❤️ {post.likesCount ?? 0} Likes
                </span>

                <span>
                  💬 {post.commentsCount ?? 0} Comments
                </span>
              </div>

            </div>
          ))
        )}

      </div>
    </div>
  );
}

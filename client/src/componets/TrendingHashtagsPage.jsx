
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./TrendingHashtagsPage.css";

const API_BASE = import.meta.env.VITE_API_URL;

export default function TrendingHashtagsPage() {
  const navigate = useNavigate();

  const [hashtags, setHashtags] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchHashtags = async () => {
      try {
        setLoading(true);
        setError("");

        if (!API_BASE) {
          throw new Error("API URL is not configured.");
        }

        const response = await fetch(
          `${API_BASE}/api/student/all-hashtags`,
          {
            method: "GET",
            credentials: "include",
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            `Server error: ${response.status}`
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Invalid hashtag response from server.");
        }

        const validTags = data.filter(
          (item) =>
            item &&
            typeof item.tag === "string" &&
            item.tag.trim() !== ""
        );

        setHashtags(validTags);

      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("Trending hashtags error:", err);

        setError(err.message || "Unable to load hashtags.");

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchHashtags();

    return () => controller.abort();

  }, []);

  const filteredTags = hashtags.filter((item) =>
    item.tag.toLowerCase().includes(search.toLowerCase())
  );

  const openHashtag = (tag) => {
    const cleanTag = tag.replace(/^#/, "").trim();

    if (!cleanTag) return;

    navigate(
      `/student/trending/${encodeURIComponent(cleanTag)}`
    );
  };

  return (
    <div className="hashtagsWrapper">
      <div className="hashtagsContainer">

        <div className="hashtagsHeader">
          <h2>🔥 Explore Hashtags</h2>
          <p>Browse every hashtag used on Gronxity.</p>
        </div>

        <input
          type="text"
          placeholder="Search hashtag..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="hashtagSearch"
        />

        {loading ? (
          <div className="loadingText">
            Loading hashtags...
          </div>

        ) : error ? (
          <div className="loadingText">
            <p>{error}</p>
            <button onClick={() => window.location.reload()}>
              Retry
            </button>
          </div>

        ) : filteredTags.length === 0 ? (
          <div className="loadingText">
            No hashtags found.
          </div>

        ) : (
          filteredTags.map((item, index) => (
            <div
              key={item.id || item._id || item.tag || index}
              className="hashtagCard"
              onClick={() => openHashtag(item.tag)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  openHashtag(item.tag);
                }
              }}
            >
              <div>
                <h3>{item.tag}</h3>
                <span>
                  {item.posts ?? 0} posts
                </span>
              </div>

              <div className="arrow">→</div>
            </div>
          ))
        )}

      </div>
    </div>
  );
}

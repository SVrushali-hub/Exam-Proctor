import { API_URL } from "../config";
import {
  useState,
  useEffect,
  useCallback
} from "react";
import TeacherPost from "./TeacherPost";
// import { AuthContext } from "../context/AuthContext.js";
import "../styles/stream.css";
function Stream({ user, code }) {

  // const { token } = useContext(AuthContext);

  const [posts, setPosts] = useState([]);
  const [commentText, setCommentText] = useState({});

  // Fetch posts
  // Fetch posts
const fetchPosts = useCallback(async (signal) => {
  try {
    const res = await fetch(
  `${API_URL}/api/stream/${encodeURIComponent(code)}`,
  {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    signal,
  }
);
    if (!res.ok) {
      throw new Error("Failed to fetch posts");
    }

    const data = await res.json();

    if (signal?.aborted) return;

    setPosts(Array.isArray(data) ? data : []);

  } catch (err) {
    if (!signal?.aborted && err.name !== "AbortError") {
  console.error("Stream error:", err);
  setPosts([]);
}
  }
}, [code]);

useEffect(() => {
  const controller = new AbortController();

  fetchPosts(controller.signal);

  return () => controller.abort();
}, [fetchPosts]);

  // Add comment
  // Add comment
const addComment = async (postId) => {
  const text = commentText[postId];

  if (!text?.trim()) return;

  try {
    const res = await fetch(
      `${API_URL}/api/stream/comment/${postId}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ text }),
      }
    );

    if (!res.ok) {
      throw new Error("Failed to add comment");
    }

    setCommentText(prev => ({
      ...prev,
      [postId]: "",
    }));

    await fetchPosts();

  } catch (err) {
    console.error("Comment error:", err);
    alert("Unable to add comment. Please try again.");
  }
};

  return (
    <div className="stream-container">

      {/* Teacher Post Form */}
      {user?.role === "teacher" && (
        <TeacherPost
  classCode={code}
  refresh={() => fetchPosts()}
/>
      )}

      {/* Posts */}
      {posts.length === 0 ? (
        <p>No announcements yet.</p>
      ) : (
        posts.map((post) => (
          <div className="post-card" key={post._id}>

            {/* Post Header */}
            <div className="post-header">

              <div className="author-avatar">
                {post.authorRole === "teacher" ? "T" : "S"}
              </div>

              <div className="author-name">
                {post.authorName || "Unknown"}
              </div>

              <div className="post-date">
                {new Date(post.createdAt).toLocaleString()}
              </div>

            </div>

            {/* Content */}
            <h3>{post.title}</h3>
            <p>{post.content}</p>

            {/* Files */}
{post.files?.length > 0 && (
  <div className="post-files">

    {post.files.map((file, idx) => {

      const fileUrl = /^https?:\/\//i.test(file)
        ? file
        : `${API_URL}/uploads/${file}`;

      const filename = file
        .split("/")
        .pop()
        .replace(/^\d+-/, "");

      return (
        <a
          key={idx}
          href={fileUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {"\u{1F4CE}"} {filename}
        </a>
      );

    })}

  </div>
)}
            {/* Comments */}
            <div className="comments">

              {post.comments?.map((c, idx) => (
                <div className="comment" key={idx}>

                  <div className="comment-avatar">
                    {c.userRole === "teacher" ? "T" : "S"}
                  </div>

                  <div className="comment-body">
                    <strong>{c.userName}</strong>
                    <p>{c.text}</p>
                  </div>

                </div>
              ))}

              {/* Add comment */}
              <div className="add-comment">

                <input
                  type="text"
                  placeholder="Add a comment..."
                  value={commentText[post._id] || ""}
                  onChange={(e) =>
                    setCommentText({
                      ...commentText,
                      [post._id]: e.target.value
                    })
                  }
                />

                <button onClick={() => addComment(post._id)}>
                  Comment
                </button>

              </div>

            </div>

          </div>
        ))
      )}

    </div>
  );
}

export default Stream;

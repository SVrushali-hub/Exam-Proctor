import { API_URL } from "../config";
import { useState, useEffect, useContext } from "react";
import TeacherPost from "./TeacherPost";
import { AuthContext } from "../context/AuthContext";
import "../styles/stream.css";
function Stream({ user, code }) {

  const { token } = useContext(AuthContext);

  const [posts, setPosts] = useState([]);
  const [commentText, setCommentText] = useState({});

  // Fetch posts
  const fetchPosts = async () => {
    try {
      const res = await fetch(`${API_URL}/api/stream/${code}`);
      const data = await res.json();
      setPosts(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [code]);

  // Add comment
  const addComment = async (postId) => {

    const text = commentText[postId];
    if (!text?.trim()) return;

    try {

      await fetch(`${API_URL}/api/stream/comment/${postId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`   // ⭐ send token
        },
        body: JSON.stringify({
          text
        }),
      });

      setCommentText({
        ...commentText,
        [postId]: ""
      });

      fetchPosts();

    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="stream-container">

      {/* Teacher Post Form */}
      {user?.role === "teacher" && (
        <TeacherPost classCode={code} refresh={fetchPosts} />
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

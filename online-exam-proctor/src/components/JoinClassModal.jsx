import { API_URL } from "../config";
import { useState } from "react";
import "../styles/modal.css";

function JoinClassModal({ onClose, onJoin }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");

    const classCode = e.target.code.value
      .trim()
      .toUpperCase();

    if (!/^[A-Z0-9]{6}$/.test(classCode)) {
      setError("Enter a valid 6-character class code");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(
        `${API_URL}/api/student/join`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            code: classCode,
          }),
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.message || "Failed to join class");
        return;
      }

      await onJoin(data);
      onClose();

    } catch {
      setError("Server error. Try again.");

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>Join Class</h2>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            name="code"
            placeholder="Enter Class Code"
            disabled={loading}
            required
          />

          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="btn cancel"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn create"
              disabled={loading}
            >
              {loading ? "Joining..." : "Join"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default JoinClassModal;
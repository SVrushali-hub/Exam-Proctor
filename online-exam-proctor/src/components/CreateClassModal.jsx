import { useState } from "react";
import "../styles/modal.css";

function CreateClassModal({ onClose, onCreate }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");

    const title = e.target.title.value.trim();
    const subject = e.target.subject.value.trim();

    if (!title || !subject) {
      setError("Class name and subject are required");
      return;
    }

    setLoading(true);

    try {
      await onCreate({
        title,
        subject,
      });

    } catch (err) {
      setError(err.message || "Failed to create class");

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>Create Class</h2>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            name="title"
            placeholder="Class Name (e.g. BE)"
            maxLength={100}
            disabled={loading}
            required
          />

          <input
            type="text"
            name="subject"
            placeholder="Subject (e.g. WebX)"
            maxLength={100}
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
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
            >
              {loading ? "Creating..." : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateClassModal;
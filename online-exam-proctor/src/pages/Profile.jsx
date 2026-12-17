import { API_URL } from "../config";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import "../styles/profile.css";

async function readResponse(res) {
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(
      data?.message || `Request failed (${res.status})`
    );
  }

  if (!data) {
    throw new Error("Invalid server response");
  }

  return data;
}

function Profile() {
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  const navigate = useNavigate();

  /* FETCH PROFILE */

  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/");
        return;
      }

      try {
        setError("");

        const res = await fetch(
          `${API_URL}/api/profile/me`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await readResponse(res);

        setProfile(data);
        setFormData(data);
        setImageFailed(false);

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  /* UPLOAD PROFILE PHOTO */

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];

    e.target.value = "";

    if (!file || uploading || saving) return;

    setError("");

    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError("Only JPG and PNG images are allowed.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Profile photo must be smaller than 2 MB.");
      return;
    }

    const token = localStorage.getItem("token");

    const form = new FormData();
    form.append("profilePic", file);

    try {
      setUploading(true);

      const res = await fetch(
        `${API_URL}/api/profile/upload-photo`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: form,
        }
      );

      const data = await readResponse(res);

      setProfile((prev) => ({
        ...prev,
        profilePic: data.profilePic,
      }));

      setFormData((prev) => ({
        ...prev,
        profilePic: data.profilePic,
      }));

      setImageFailed(false);

    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  /* INPUT CHANGE */

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /* START EDITING */

  const handleEdit = () => {
    setFormData({ ...profile });
    setError("");
    setEditing(true);
  };

  /* CANCEL EDITING */

  const handleCancel = () => {
    setFormData({ ...profile });
    setError("");
    setEditing(false);
  };

  /* SAVE PROFILE */

  const handleSave = async () => {
    if (saving || uploading) return;

    setError("");

    const safeData = {
      name: String(formData.name ?? "").trim(),
      email: String(formData.email ?? "").trim(),
    };

    if (profile.role === "student") {
      safeData.rollNo = String(
        formData.rollNo ?? ""
      ).trim();

      safeData.department = String(
        formData.department ?? ""
      ).trim();
    }

    if (profile.role === "teacher") {
      safeData.employeeId = String(
        formData.employeeId ?? ""
      ).trim();

      safeData.subject = String(
        formData.subject ?? ""
      ).trim();
    }

    if (Object.values(safeData).some((value) => !value)) {
      setError("Please fill in all profile fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(safeData.email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (profile.role === "student") {
  const rollNo = Number(safeData.rollNo);

  if (
    !/^\d+$/.test(safeData.rollNo) ||
    !Number.isSafeInteger(rollNo) ||
    rollNo <= 0
  ) {
    setError("Roll number must be a positive whole number.");
    return;
  }
}
    const token = localStorage.getItem("token");

    try {
      setSaving(true);

      const res = await fetch(
        `${API_URL}/api/profile/update`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(safeData),
        }
      );

      const data = await readResponse(res);

      setProfile(data);
      setFormData(data);
      setEditing(false);

      localStorage.setItem("userName", data.name);

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  /* LOGOUT */

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("userId");
    localStorage.removeItem("userName");

    navigate("/", { replace: true });
  };

  /* LOADING STATE */

  if (loading) {
    return (
      <DashboardLayout title="Profile">
        <p className="profile-loading-text">
          Loading profile...
        </p>
      </DashboardLayout>
    );
  }

  /* ERROR STATE */

  if (!profile) {
    return (
      <DashboardLayout title="Profile">
        <div className="profile-card">
          <p className="profile-error" role="alert">
            {error || "Unable to load profile."}
          </p>

          <div className="profile-actions">
            <button
              className="edit-btn"
              onClick={() => window.location.reload()}
            >
              Retry
            </button>

            <button
              className="logout-btn"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  /* PROFILE INITIALS */

  const initials =
    profile.name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join("") || "U";

  /* REUSABLE PROFILE FIELD */

  const renderField = (label, name, type = "text") => (
    <div>
      <strong>{label}:</strong>

      {editing ? (
        <input
          type={type}
          name={name}
          aria-label={label}
          value={formData[name] ?? ""}
          onChange={handleChange}
          className="edit-input"
          disabled={saving}
        />
      ) : (
        <span>{profile[name] || "Not available"}</span>
      )}
    </div>
  );

  return (
    <DashboardLayout title="Profile">

      <div className="profile-card">

        {/* PROFILE PHOTO */}

        <div className="profile-pic-wrapper">

          {profile.profilePic && !imageFailed ? (
            <img
              src={profile.profilePic}
              alt="Profile"
              className="profile-picture"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div
              className="profile-placeholder"
              aria-label="Profile initials"
            >
              {initials}
            </div>
          )}

          <label className="upload-btn">
            {uploading ? "Uploading..." : "Change Photo"}

            <input
              type="file"
              accept="image/jpeg,image/png"
              onChange={handleImageUpload}
              disabled={uploading || saving}
              aria-label="Change profile photo"
            />
          </label>

        </div>

        {/* NAME */}

        {editing ? (
          <input
            name="name"
            aria-label="Full name"
            value={formData.name ?? ""}
            onChange={handleChange}
            className="edit-input"
            disabled={saving}
          />
        ) : (
          <h2>{profile.name}</h2>
        )}

        <p className="role">
          {profile.role?.toUpperCase()}
        </p>

        {/* ERROR MESSAGE */}

        {error && (
          <p className="profile-error" role="alert">
            {error}
          </p>
        )}

        {/* PROFILE INFORMATION */}

        <div className="profile-info">

          {renderField("Email", "email", "email")}

          {profile.role === "student" && (
            <>
              {renderField("Roll No", "rollNo")}
              {renderField("Department", "department")}
            </>
          )}

          {profile.role === "teacher" && (
            <>
              {renderField("Employee ID", "employeeId")}
              {renderField("Subject", "subject")}
            </>
          )}

        </div>

        {/* ACTION BUTTONS */}

        <div className="profile-actions">

          {editing ? (
            <>
              <button
                onClick={handleSave}
                className="save-btn"
                disabled={saving || uploading}
              >
                {saving ? "Saving..." : "Save"}
              </button>

              <button
                onClick={handleCancel}
                className="cancel-btn"
                disabled={saving}
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              onClick={handleEdit}
              className="edit-btn"
              disabled={uploading}
            >
              Edit Profile
            </button>
          )}

          <button
            onClick={handleLogout}
            className="logout-btn"
            disabled={saving || uploading}
          >
            Logout
          </button>

        </div>

      </div>

    </DashboardLayout>
  );
}

export default Profile;
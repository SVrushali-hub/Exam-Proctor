import { API_URL } from "../config";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import ClassCard from "../components/ClassCard";
import CreateClassModal from "../components/CreateClassModal";
import "../styles/dashboard.css";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext.js";
function TeacherDashboard() {
  const [showModal, setShowModal] = useState(false);
  const [classes, setClasses] = useState([]);

  const navigate = useNavigate();
  const { logout } = useContext(AuthContext);

const handleLogout = () => {
  logout();
  navigate("/", { replace: true });
};

  /* =========================
     CREATE CLASS
     ========================= */
  const handleCreateClass = async (newClass) => {
  const res = await fetch(
    `${API_URL}/api/teacher/classes`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify(newClass),
    }
  );

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(
      data.message || "Failed to create classroom"
    );
  }

  setClasses((prev) => [...prev, data]);
  setShowModal(false);
};

  /* =========================
     DELETE CLASS
     ========================= */
  const handleDeleteClass = async (classId) => {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete this class?"
  );

  if (!confirmDelete) return;

  try {
    const res = await fetch(
      `${API_URL}/api/teacher/classes/${classId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      }
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(
        data.message || "Failed to delete classroom"
      );
    }

    setClasses((prev) =>
      prev.filter((cls) => cls._id !== classId)
    );

  } catch (error) {
    console.error("Delete classroom error:", error);

    alert(error.message || "Unable to delete classroom");
  }
};

  /* =========================
     LOAD CLASSES
     ========================= */
  useEffect(() => {
  const controller = new AbortController();

  const fetchClasses = async () => {
    try {
      const res = await fetch(
        `${API_URL}/api/teacher/classes`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          signal: controller.signal,
        }
      );

      if (!res.ok) {
        throw new Error("Failed to fetch classrooms");
      }

      const data = await res.json();

      if (controller.signal.aborted) return;

      setClasses(
        Array.isArray(data.classes) ? data.classes : []
      );

    } catch (error) {
      if (controller.signal.aborted) return;

      console.error("Teacher dashboard error:", error);
    }
  };

  fetchClasses();

  return () => controller.abort();
}, []);
  return (
    <DashboardLayout title="Teacher Dashboard">
      {/* TOP BAR */}
      <div className="dashboard-topbar">
        <h2>Your Classes</h2>

        <div className="topbar-actions">
          <button
            className="primary-btn"
            onClick={() => setShowModal(true)}
          >
            + Create Class
          </button>

          <button
            className="logout-btn"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </div>

      {/* CONTENT */}
      {classes.length === 0 ? (
        <div className="empty-state">
          <h3>No classes yet</h3>
          <p>Click “Create Class” to get started</p>
        </div>
      ) : (
        <div className="dashboard-grid">
          {classes.map((cls) => (
            <ClassCard
  key={cls._id}
  title={cls.title}
  subject={cls.subject}   // ✅ NOW WORKS
  code={cls.code}
  studentsCount={cls.students?.length || 0}
  onDelete={() => handleDeleteClass(cls._id)}
/>
))}
        </div>
      )}

      {/* MODAL */}
      {showModal && (
        <CreateClassModal
          onClose={() => setShowModal(false)}
          onCreate={handleCreateClass}
        />
      )}
    </DashboardLayout>
  );
}

export default TeacherDashboard;

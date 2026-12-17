import { API_URL } from "../config";
import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { useNavigate } from "react-router-dom";
import "../styles/studentResult.css"
import "../styles/examResults.css";
import {
  getResultStatus,
  getStatusClass
} from "../utils/resultUtils";
function StudentResults() {

  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

 useEffect(() => {
  const controller = new AbortController();

  const fetchAttempts = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await fetch(
        `${API_URL}/api/student/attempts`,
        {
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!res.ok) {
        throw new Error("Failed to fetch attempts");
      }

      const data = await res.json();

      if (controller.signal.aborted) return;

      setAttempts(Array.isArray(data) ? data : []);

    } catch (err) {
      if (controller.signal.aborted) return;

      console.error("Error fetching attempts:", err);

    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  fetchAttempts();

  return () => controller.abort();
}, []);

  return (

    <DashboardLayout title="My Results">

      {loading ? (
        <p>Loading results...</p>
      ) : attempts.length === 0 ? (
        <p>No exams attempted yet.</p>
      ) : (

        <div className="student-results-wrapper results-table-wrapper">
          <table className="results-table">

            <thead>
              <tr>
                <th>Rank</th>
                <th>Exam</th>
                <th>Score</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>

              {[...attempts]
                .sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0))
                .map((a, index) => {

                  const score = a.totalScore ??
                    Object.values(a.marksGiven || {}).reduce(
                      (sum, m) => sum + Number(m || 0),
                      0
                    );

                  const totalMarks = a.examId?.questions?.reduce(
                    (sum, q) => sum + Number(q.marks || 0),
                    0
                  ) || 0;

                  const percentage = totalMarks > 0
                    ? (score / totalMarks) * 100
                    : 0;

                  // const status = percentage >= 40 ? "Pass" : "Fail";
                  const status = getResultStatus(a);

                  return (

                    <tr key={a._id}>

                      <td>{index + 1}</td>

                      <td>{a.examId?.title || "Exam Deleted"}</td>

                      <td>
                        {status === "Pending"
                          ? "Not graded"
                          : `${score} / ${totalMarks}`}
                        <br />
                        <span className={getStatusClass(status)}>
                          {status}

                          {["Pass", "Fail"].includes(status) &&
                            totalMarks > 0 &&
                            ` (${percentage.toFixed(1)}%)`}
                        </span>
                      </td>

                      <td>
                        <button
                          className="view-btn"
                          onClick={() => navigate(`/result/${a._id}`)}
                        >
                          View Details
                        </button>
                      </td>

                    </tr>

                  );

                })}

            </tbody>

          </table>
        </div>

      )}

    </DashboardLayout>

  );

}

export default StudentResults;

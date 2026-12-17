import { API_URL } from "../config";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import "../styles/examResults.css";
import {
  getResultStatus,
  getStatusClass
} from "../utils/resultUtils";
function ExamResults() {

  const { examId } = useParams();
  const navigate = useNavigate();

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
  const controller = new AbortController();

  const fetchResults = async () => {
    try {
      const res = await fetch(
        `${API_URL}/api/exams/results/${examId}`,
        {
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      );

      if (!res.ok) {
        throw new Error("Failed to fetch results");
      }

      const data = await res.json();

      if (controller.signal.aborted) return;

      setResults(Array.isArray(data) ? data : []);

    } catch (err) {
      if (controller.signal.aborted) return;

      console.error("Error fetching results:", err);

    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  fetchResults();

  return () => controller.abort();
}, [examId]);

  if (loading) {
    return (
      <div className="results-container">
        <p>Loading results...</p>
      </div>
    );
  }

  return (

    <div className="results-container">

      <div className="results-header">
        <h2>Exam Results</h2>
      </div>

      {results.length === 0 ? (

        <p className="no-results">
          No students have submitted this exam yet.
        </p>

      ) : (

        // <table className="results-table">
        <div className="results-table-wrapper">
          <table className="results-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Student</th>
                <th>Score</th>
                <th>Status</th>
                <th>Violations</th>
                <th>Attempt</th>
              </tr>
            </thead>
            <tbody>

              {[...results]
                .sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0))
                .map((r, index) => {

                  const score = r.totalScore ??
                    Object.values(r.marksGiven || {}).reduce(
                      (sum, m) => sum + Number(m?.score ?? m ?? 0),
                      0
                    );

                  const totalMarks = r.examId?.questions?.reduce(
                    (sum, q) => sum + Number(q.marks || 0),
                    0
                  ) || 0;

                  // const percentage = totalMarks > 0
                  //   ? (score / totalMarks) * 100
                  //   : 0;

                  // const isDescriptive = r.examId?.type === "descriptive";

                  // const status = isDescriptive
                  //   ? "Pending"
                  //   : percentage >= 40
                  //     ? "Pass"
                  //     : "Fail";

                  // const isSuspicious = r.violations > 3;
                  const status = getResultStatus(r);
                  return (

                    <tr key={r._id}>

                      {/* ✅ RANK */}
                      <td>{index + 1}</td>

                      <td>
                        {r.studentId?.name || "Unknown"}
                      </td>

                      <td className="score-cell">
                        {score} / {totalMarks}
                      </td>

                      <td>
                        <span className={getStatusClass(status)}>
                          {status}
                        </span>
                        {/* <span className={
                          status === "Pass"
                            ? "status-pass"
                            : status === "Pending"
                              ? "status-pending"
                              : status === "Disqualified"
                                ? "status-disqualified"
                                : "status-fail"
                        }>
                          {status}
                        </span> */}
                      </td>

                      <td>
                        {r.violations > 2 ? (
                          <span className="violation-high">
                            {r.violations} ⚠
                          </span>
                        ) : (
                          <span className="violation-normal">
                            {r.violations}
                          </span>
                        )}
                      </td>

                      <td>
                        <button
                          className="view-btn"
                          onClick={() =>
                            navigate(`/attempt/${r._id}`)
                          }
                        >
                          View Attempt
                        </button>
                      </td>

                    </tr>

                  );

                })}

            </tbody>

            {/* </table> */}
          </table>
        </div>
      )}

    </div>

  );

}

export default ExamResults;

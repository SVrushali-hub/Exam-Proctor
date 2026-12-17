import { API_URL } from "../config";
import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import "../styles/attempt.css";
import MathText from "../components/MathText";
import {
  getResultStatus,
  getStatusClass,
  getAnswerText,
  hasSavedGrades
} from "../utils/resultUtils";

function AttemptView() {

  const { attemptId } = useParams();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);
  const [marks, setMarks] = useState({});
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(false);

  const fetchAttempt = useCallback(async (signal) => {
  try {
    const res = await fetch(
      `${API_URL}/api/exams/attempt/${attemptId}`,
      {
        signal,
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`
        }
      }
    );

    if (!res.ok) {
      throw new Error("Failed to fetch attempt");
    }

    const data = await res.json();

    if (signal?.aborted) return;

    setAttempt(data);
    setMarks({ ...(data.marksGiven || {}) });
    setError("");

  } catch (err) {
    if (signal?.aborted) return;

    console.error(err.message);
    setError(err.message);
  }
}, [attemptId]);

useEffect(() => {
  const controller = new AbortController();

  fetchAttempt(controller.signal);

  return () => controller.abort();
}, [fetchAttempt]);

  const exam = attempt?.examId;

  const isDescriptive = exam?.type === "descriptive";
  const canGrade =
    isDescriptive && !attempt?.cheatingFlag;

  const status = attempt
    ? getResultStatus(attempt)
    : "Pending";
  // ✅ Total allowed marks
  const totalAllowedMarks = exam
    ? exam.questions.reduce((sum, q) => sum + Number(q.marks || 0), 0)
    : 0;

  // ✅ Current total entered
  const totalGivenMarks = Object.values(marks).reduce(
    (sum, m) => sum + Number(m || 0),
    0
  );

  // const handleMarksChange = (qIndex, value) => {

  //   const maxMarks = Number(exam.questions[qIndex]?.marks || 0);

  //   if (value > maxMarks) {
  //     alert(`Max allowed is ${maxMarks}`);
  //     return;
  //   }

  //   if (value < 0) {
  //     alert("Marks cannot be negative");
  //     return;
  //   }

  //   const updatedMarks = {
  //     ...marks,
  //     [qIndex]: value
  //   };

  //   const total = Object.values(updatedMarks).reduce(
  //     (sum, m) => sum + Number(m || 0),
  //     0
  //   );

  //   if (total > totalAllowedMarks) {
  //     alert(`Total marks cannot exceed ${totalAllowedMarks}`);
  //     return;
  //   }

  //   setMarks(updatedMarks);
  // };
  const handleMarksChange = (qIndex, value) => {
    const maxMarks = Number(
      exam.questions[qIndex]?.marks || 0
    );

    if (value === "") {
      setMarks(prev => ({
        ...prev,
        [qIndex]: ""
      }));
      return;
    }

    const numericValue = Number(value);

    if (
      !Number.isFinite(numericValue) ||
      numericValue < 0 ||
      numericValue > maxMarks
    ) {
      alert(`Marks must be between 0 and ${maxMarks}`);
      return;
    }

    setMarks(prev => ({
      ...prev,
      [qIndex]: numericValue
    }));
  };
  // const saveMarks = async () => {

  //   if (!isDescriptive) {
  //     alert("Manual grading is only allowed for descriptive exams");
  //     return;
  //   }

  //   if (Object.keys(marks).length === 0) {
  //     alert("Please enter marks before saving");
  //     return;
  //   }

  //   if (totalGivenMarks > totalAllowedMarks) {
  //     alert(`Total marks cannot exceed ${totalAllowedMarks}`);
  //     return;
  //   }

  //   setLoading(true);
  //   setError("");

  //   try {

  //     const token = localStorage.getItem("token");
  //     // console.log("TOKEN:", token); // 🔍 DEBUG

  //     const res = await fetch(
  //       `${API_URL}/api/exams/grade`,
  //       {
  //         method: "POST",
  //         headers: {
  //           "Content-Type": "application/json",
  //           Authorization: `Bearer ${token}`
  //         },
  //         body: JSON.stringify({
  //           attemptId,
  //           marks,
  //           password
  //         })
  //       }
  //     );

  //     const data = await res.json();

  //     if (!res.ok) {

  //       // ✅ Password required flow
  //      if (res.status === 403 && data?.message?.includes("Password")) {
  //         setShowPassword(true);
  //         setLoading(false);
  //         return;
  //       }

  //       setError(data.message || "Something went wrong");
  //       setShake(true);

  //       setTimeout(() => setShake(false), 500);
  //       setLoading(false);
  //       return;
  //     }

  //     alert("Marks saved successfully ✅");

  //     setShowPassword(false);
  //     setPassword("");
  //     setMarks({});
  //     setLoading(false);

  //     // 🔄 Refresh updated data
  //     fetchAttempt();

  //   } catch (err) {
  //     console.log(err);
  //     setLoading(false);
  //   }
  // };
  const saveMarks = async () => {
    if (loading || !canGrade) return;

    const missingMarks = exam.questions.some(
      (_, index) =>
        marks[index] === undefined ||
        marks[index] === null ||
        marks[index] === ""
    );

    if (missingMarks) {
      alert("Please enter marks for every question.");
      return;
    }

    if (totalGivenMarks > totalAllowedMarks) {
      alert(`Total marks cannot exceed ${totalAllowedMarks}`);
      return;
    }

    // Password required for editing saved grades
    if (hasSavedGrades(attempt) && !showPassword) {
      setPassword("");
      setError("");
      setShowPassword(true);
      return;
    }

    if (showPassword && !password.trim()) {
      setError("Please enter your password");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(
        `${API_URL}/api/exams/grade`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`
          },
          body: JSON.stringify({
            attemptId,
            marks,
            password
          })
        }
      );

      const data = await res.json();

      if (!res.ok) {
        if (
          res.status === 403 &&
          data.message === "Password required to change marks"
        ) {
          setShowPassword(true);
          return;
        }

        setError(data.message || "Failed to save marks");

        if (showPassword) {
          setShake(true);
          setTimeout(() => setShake(false), 500);
        }

        return;
      }

      setShowPassword(false);
      setPassword("");

      setAttempt(prev => ({
        ...prev,
        marksGiven: { ...marks },
        totalScore: data.totalGiven,
        resultStatus: data.resultStatus
      }));

      alert("Marks saved successfully");

      await fetchAttempt();

    } catch {
      setError("Unable to save marks. Please try again.");
    } finally {
      setLoading(false);
    }
  };
  // if (!attempt) return <p>Loading...</p>;
 if (!attempt) {
  return <p>{error || "Loading..."}</p>;
}

if (!exam) {
  return <p>Exam not found.</p>;
}

  return (

    <div className="attempt-container">

      <div className="attempt-header">
        <h2>{exam.title}</h2>

        <div className="student-info">
          <p><b>Student:</b> {attempt.studentId?.name}</p>
          <p><b>Violations:</b> {attempt.violations}</p>
          <p><b>Type:</b> {exam.type}</p>
          <p>
            <b>Status:</b>{" "}
            <span className={getStatusClass(status)}>
              {status}
            </span>
          </p>
        </div>
      </div>

      <hr />

      {/* ✅ TOTAL DISPLAY */}
      {isDescriptive && (
        <div className="total-marks">
          <b>Total:</b> {totalGivenMarks} / {totalAllowedMarks}
        </div>
      )}

      <div className="questions-section">

        {exam.questions.map((q, index) => (

          <div key={index} className="question-card">

            <div className="question-title">
              {index + 1}. <MathText text={q.question} />
              <span className="marks">
                ({q.marks} marks)
              </span>
            </div>

            {/* <div className="student-answer">
              {attempt.answers[index] || "No answer"}
            </div> */}
            <div className="student-answer">
              <b>Student Answer:</b>{" "}
              {getAnswerText(
                q,
                attempt.answers?.[index],
                exam.type
              )}
            </div>

            {exam.type === "quiz" && (
              <div className="correct-answer">
                <b>Correct Answer:</b>{" "}
                <MathText text={q.options?.[q.correctAnswer]} />
              </div>
            )}
            {/* ✅ Only show grading for descriptive */}
            {isDescriptive && (
              <div className="grading">
                <label>Marks Given</label>

                {/* <input
                  type="number"
                  min="0"
                  max={q.marks}
                  value={marks[index] ?? ""}
                  onChange={(e) => {
                    const value = Number(e.target.value);

                    if (value > q.marks) {
                      alert(`Max allowed for this question is ${q.marks}`);
                      return;
                    }

                    if (value < 0) {
                      alert("Marks cannot be negative");
                      return;
                    }

                    handleMarksChange(index, value);
                  }}
                /> */}
                <input
  type="number"
  min="0"
  max={q.marks}
  step="any"
  value={marks[index] ?? ""}
  onChange={(e) =>
    handleMarksChange(index, e.target.value)
  }
  disabled={loading || !canGrade}
/>
              </div>
            )}

          </div>

        ))}

      </div>
{error && !showPassword && (
  <p className="error-text">{error}</p>
)}
 {/* Save or update marks */}
{canGrade && (
  <button
    className="save-btn"
    onClick={saveMarks}
    disabled={loading}
  >
    {loading
      ? "Saving..."
      : hasSavedGrades(attempt)
        ? "Update Marks"
        : "Save Marks"}
  </button>
)}
      <button
        className="backbtn"
        onClick={() => navigate(-1)}
      >
        Back
      </button>

      {/* PASSWORD MODAL */}
      {showPassword && (

        <div className="password-modal">

          <div className={`password-box ${shake ? "shake" : ""}`}>

            <h3>Confirm Teacher Password</h3>

            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {error && (
              <p className="error-text">{error}</p>
            )}

            <div className="password-actions">

              <button
                className="confirm-btn"
                onClick={saveMarks}
                disabled={loading}
              >
                {loading ? "Verifying..." : "Confirm"}
              </button>

             <button
  className="cancel-btn"
  disabled={loading}
  onClick={() => {
    setShowPassword(false);
    setPassword("");
    setError("");
  }}
>
  Cancel
</button>

            </div>

          </div>

        </div>

      )}

    </div>
  );

}

export default AttemptView;

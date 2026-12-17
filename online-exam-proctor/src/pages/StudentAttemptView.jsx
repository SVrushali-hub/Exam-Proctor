import { API_URL } from "../config";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import "../styles/attempt.css";
import MathText from "../components/MathText";
import {
  getResultStatus,
  getStatusClass,
  getAnswerText
} from "../utils/resultUtils";
function StudentAttemptView() {

  const { attemptId } = useParams();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
  const controller = new AbortController();

  const fetchAttempt = async () => {
    try {
      const res = await fetch(
        `${API_URL}/api/exams/attempt/${attemptId}`,
        {
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      );

      if (!res.ok) {
        throw new Error("Failed to fetch attempt");
      }

      const data = await res.json();

      if (controller.signal.aborted) return;

      setAttempt(data);
      setError("");

    } catch (err) {
      if (controller.signal.aborted) return;

      setError(err.message);
    }
  };

  fetchAttempt();

  return () => controller.abort();
}, [attemptId]);

  if (!attempt) {
    return <p>{error || "Loading..."}</p>;
  }

  const exam = attempt.examId;
  const status = getResultStatus(attempt);
  const totalMarks = exam.questions.reduce(
    (sum, q) => sum + Number(q.marks || 0),
    0
  );

  const score = attempt.totalScore ??
    Object.values(attempt.marksGiven || {}).reduce(
      (sum, m) => sum + Number(m || 0),
      0
    );

  return (

    <div className="attempt-container">

      <div className="attempt-header">
        <h2>{exam.title}</h2>

        <div className="student-info">
          <p>
            <b>Score:</b>{" "}
            {status === "Pending"
              ? "Not graded"
              : `${score} / ${totalMarks}`}
          </p>

          <p>
            <b>Status:</b>{" "}
            <span className={getStatusClass(status)}>
              {status}
            </span>
          </p>

          <p>
            <b>Violations:</b> {attempt.violations}
          </p>
        </div>
      </div>

      <hr />

      <div className="questions-section">

        {exam.questions.map((q, index) => {

          const studentAnswer = attempt.answers?.[index];

          const hasAnswer =
            studentAnswer !== undefined &&
            studentAnswer !== null &&
            studentAnswer !== "";

          const isCorrect =
            exam.type === "quiz" &&
            hasAnswer &&
            Number(studentAnswer) === Number(q.correctAnswer);
          return (

            <div key={index} className="question-card">

              <div className="question-title">
                {index + 1}. <MathText text={q.question} />
                <span className="marks">
                  ({q.marks} marks)
                </span>
              </div>

              {/* Student Answer */}
              <div className="student-answer">
                <b>Your Answer:</b>{" "}
                <MathText
                  text={getAnswerText(q, studentAnswer, exam.type)}
                />
              </div>

              {exam.type === "descriptive" &&
                attempt.marksGiven?.[index] != null && (
                  <div className="correct-answer">
                    <b>Marks Awarded:</b>{" "}
                    {attempt.marksGiven[index]} / {q.marks}
                  </div>
                )}

              {/* Quiz correct answer */}
              {exam.type === "quiz" && (
                <>
                  <div className="correct-answer">
                    <b>Correct Answer:</b>{" "}
                    <MathText text={q.options?.[q.correctAnswer]} />
                  </div>

                  <div className={
                    isCorrect ? "correct-text" : "wrong-text"
                  }>{!hasAnswer
                    ? "Not answered"
                    : isCorrect
                      ? "✔ Correct"
                      : "✖ Wrong"}
                  </div>
                </>
              )}

            </div>

          );

        })}

      </div>
      <button
        className="backbtn"
        onClick={() => navigate("/student/results")}
      >
        Back
      </button>
    </div>

  );

}

export default StudentAttemptView;

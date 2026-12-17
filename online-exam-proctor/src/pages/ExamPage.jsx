
import { API_URL } from "../config";
import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Webcam from "react-webcam";
import "../styles/exam.css";
import MathText from "../components/MathText";

function ExamPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const webcamRef = useRef(null);
  const canvasRef = useRef(null);

  const answersRef = useRef({});
  const violationsRef = useRef(0);
  const deadlineRef = useRef(0);
  const submittingRef = useRef(false);
  const completedRef = useRef(false);
  const startingRef = useRef(false);
  const frameInProgressRef = useRef(false);
  const lastViolationTimeRef = useRef(0);
  const fullscreenUsedRef = useRef(false);
  const autoSubmitTriggeredRef = useRef(false);

  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [violations, setViolations] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [examStarted, setExamStarted] = useState(false);
  const [starting, setStarting] = useState(false);
  const [cameraError, setCameraError] = useState("");

  /* ===============================
     Fetch Exam
  =============================== */

  useEffect(() => {
    const controller = new AbortController();

    const fetchExam = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          navigate("/studentsignin", { replace: true });
          return;
        }

        const res = await fetch(
          `${API_URL}/api/exams/exam/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        const data = await res.json();

        if (!res.ok) {
          if (data.attemptId) {
            alert("You already attempted this exam");
          } else {
            alert(data.message || "Unable to load exam");
          }

          navigate("/studentdashboard", { replace: true });
          return;
        }

        if (controller.signal.aborted) return;

        setExam(data);
        setTimeLeft((Number(data.duration) || 30) * 60);

      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("Fetch exam error:", err.message);
        alert("Unable to load exam");
        navigate("/studentdashboard", { replace: true });
      }
    };

    fetchExam();

    return () => controller.abort();

  }, [id, navigate]);

  /* ===============================
     Record Violation
  =============================== */

  const recordViolation = useCallback(() => {
    if (submittingRef.current || completedRef.current) {
      return;
    }

    violationsRef.current += 1;
    setViolations(violationsRef.current);
  }, []);

  /* ===============================
     Prevent Accidental Reload
  =============================== */

  useEffect(() => {
    if (!examStarted) return;

    const warnReload = (e) => {
      if (completedRef.current) return;

      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", warnReload);

    return () =>
      window.removeEventListener("beforeunload", warnReload);

  }, [examStarted]);

  /* ===============================
     Start Exam
  =============================== */

  const startExam = async () => {
    if (!exam || startingRef.current || examStarted) {
      return;
    }

    startingRef.current = true;
    setStarting(true);

    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }

      fullscreenUsedRef.current =
        Boolean(document.fullscreenElement);

    } catch (err) {
      console.warn("Fullscreen unavailable:", err.message);
      fullscreenUsedRef.current = false;
    }

    if (!fullscreenUsedRef.current) {
      alert(
        "Fullscreen is unavailable. The exam will continue in normal screen mode."
      );
    }

    const durationSeconds =
      (Number(exam.duration) || 30) * 60;

    deadlineRef.current =
      Date.now() + durationSeconds * 1000;

    setTimeLeft(durationSeconds);
    setExamStarted(true);

    startingRef.current = false;
    setStarting(false);
  };

  /* ===============================
     Exit Fullscreen Safely
  =============================== */

  const exitFullscreen = useCallback(async () => {
    try {
      if (
        document.fullscreenElement &&
        document.exitFullscreen
      ) {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.warn("Fullscreen exit:", err.message);
    }
  }, []);

  /* ===============================
     Submit Exam
  =============================== */

  const handleSubmit = useCallback(
    async (automatic = false) => {
      if (
        submittingRef.current ||
        completedRef.current
      ) {
        return;
      }

      const expired =
        deadlineRef.current > 0 &&
        Date.now() >= deadlineRef.current;

      const isAutomatic = automatic || expired;

      const latestAnswers = {
        ...answersRef.current,
      };

      if (
        !isAutomatic &&
        Object.keys(latestAnswers).length === 0
      ) {
        alert("Please answer at least one question.");
        return;
      }

      submittingRef.current = true;
      setSubmitted(true);

      try {
        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error(
            "Your login session has expired."
          );
        }

        const res = await fetch(
          `${API_URL}/api/exams/submit`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              examId: id,
              answers: latestAnswers,
              violations: violationsRef.current,
            }),
          }
        );

        const data = await res.json();

        if (!res.ok) {
          if (data.attemptId) {
            completedRef.current = true;

            await exitFullscreen();

            alert("You already attempted this exam");

            navigate("/studentdashboard", {
              replace: true,
            });

            return;
          }

          throw new Error(
            data.message || "Failed to submit exam"
          );
        }

        completedRef.current = true;

        await exitFullscreen();

        if (exam?.type === "descriptive") {
          alert(
            "Exam submitted successfully! Your result is pending teacher evaluation."
          );
        } else {
          alert(
            `Exam submitted! Score: ${data.totalScore}`
          );
        }

        navigate("/studentdashboard", {
          replace: true,
        });

      } catch (err) {
        console.error("Submit error:", err.message);

        submittingRef.current = false;
        setSubmitted(false);

        alert(
          `${err.message || "Submission failed"}. Please retry submission.`
        );
      }
    },
    [id, navigate, exam?.type, exitFullscreen]
  );

  /* ===============================
     Accurate Exam Timer
  =============================== */

  useEffect(() => {
    if (!examStarted || submitted) return;

    const updateTimer = () => {
      if (
        submittingRef.current ||
        completedRef.current
      ) {
        return;
      }

      const remaining = Math.max(
        0,
        Math.ceil(
          (deadlineRef.current - Date.now()) / 1000
        )
      );

      setTimeLeft(remaining);

      if (
        remaining === 0 &&
        !autoSubmitTriggeredRef.current
      ) {
        autoSubmitTriggeredRef.current = true;
        handleSubmit(true);
      }
    };

    updateTimer();

    const timer = setInterval(updateTimer, 250);

    document.addEventListener(
      "visibilitychange",
      updateTimer
    );

    return () => {
      clearInterval(timer);

      document.removeEventListener(
        "visibilitychange",
        updateTimer
      );
    };

  }, [examStarted, submitted, handleSubmit]);

  /* ===============================
     Tab Switch Detection
  =============================== */

  useEffect(() => {
    if (!examStarted || submitted) return;

    const handleVisibility = () => {
      if (
        document.hidden &&
        !submittingRef.current &&
        !completedRef.current
      ) {
        recordViolation();
        alert("Tab switching detected!");
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    return () =>
      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );

  }, [examStarted, submitted, recordViolation]);

  /* ===============================
     Fullscreen Exit Detection
  =============================== */

  useEffect(() => {
    if (!examStarted || submitted) return;

    const handleFullscreen = () => {
      if (
        fullscreenUsedRef.current &&
        !document.fullscreenElement &&
        !submittingRef.current &&
        !completedRef.current
      ) {
        recordViolation();
        alert("You exited fullscreen!");
      }
    };

    document.addEventListener(
      "fullscreenchange",
      handleFullscreen
    );

    return () =>
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreen
      );

  }, [examStarted, submitted, recordViolation]);

  /* ===============================
     Disable Copy / Paste
  =============================== */

  useEffect(() => {
    if (!examStarted || submitted) return;

    const disable = (e) => e.preventDefault();

    const events = [
      "copy",
      "paste",
      "cut",
      "contextmenu",
    ];

    events.forEach((event) => {
      document.addEventListener(event, disable);
    });

    return () => {
      events.forEach((event) => {
        document.removeEventListener(event, disable);
      });
    };

  }, [examStarted, submitted]);

  /* ===============================
     Keyboard Blocking
  =============================== */

  useEffect(() => {
    if (!examStarted || submitted) return;

    const handleKeys = (e) => {
      const key = e.key.toLowerCase();
      const modifier = e.ctrlKey || e.metaKey;

      if (
        e.key === "F12" ||
        (modifier && ["u", "c", "v"].includes(key))
      ) {
        e.preventDefault();
        alert("Shortcut blocked!");
      }
    };

    document.addEventListener("keydown", handleKeys);

    return () =>
      document.removeEventListener(
        "keydown",
        handleKeys
      );

  }, [examStarted, submitted]);

  /* ===============================
     Send Webcam Frames
  =============================== */

  useEffect(() => {
    if (!examStarted || submitted) return;

    let active = true;
    let controller = null;

    const sendFrame = async () => {
      if (
        !active ||
        !webcamRef.current ||
        submittingRef.current ||
        completedRef.current ||
        frameInProgressRef.current ||
        Date.now() >= deadlineRef.current
      ) {
        return;
      }

      frameInProgressRef.current = true;

      try {
        const screenshot =
          webcamRef.current.getScreenshot();

        if (!screenshot) return;

        const image = screenshot.split(",")[1];

        if (!image) return;

        controller = new AbortController();

        const res = await fetch(
          `${API_URL}/api/proctor/frame`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
            body: JSON.stringify({
              examId: id,
              image,
            }),
            signal: controller.signal,
          }
        );

        if (!res.ok) {
          console.error(
            "Proctoring request failed:",
            res.status
          );
          return;
        }

        const data = await res.json();

        if (
          !active ||
          submittingRef.current ||
          completedRef.current
        ) {
          return;
        }

        const canvas = canvasRef.current;
        const video = webcamRef.current?.video;

        if (
          !canvas ||
          !video ||
          !video.videoWidth ||
          !video.videoHeight
        ) {
          return;
        }

        const ctx = canvas.getContext("2d");

        if (!ctx) return;

        const width = video.videoWidth;
        const height = video.videoHeight;

        if (canvas.parentElement) {
          canvas.parentElement.style.aspectRatio =
            `${width} / ${height}`;
        }

        canvas.width = width;
        canvas.height = height;

        ctx.clearRect(0, 0, width, height);

        if (Array.isArray(data.boxes)) {
          data.boxes.forEach((b) => {
            if (
              !Array.isArray(b.box) ||
              b.box.length !== 4
            ) {
              return;
            }

            const [x1, y1, x2, y2] = b.box;

            ctx.strokeStyle = "#ff0000";
            ctx.lineWidth = 2;

            ctx.strokeRect(
              x1,
              y1,
              x2 - x1,
              y2 - y1
            );

            ctx.fillStyle = "#ff0000";
            ctx.font = "16px Arial";

            ctx.fillText(
              b.label || "",
              x1 + 4,
              Math.max(16, y1 - 6)
            );
          });
        }

        if (
          data.violation &&
          Date.now() - lastViolationTimeRef.current > 5000
        ) {
          lastViolationTimeRef.current = Date.now();

          recordViolation();

          console.warn(
            `Violation detected: ${data.type}`
          );
        }

      } catch (err) {
        if (err.name !== "AbortError") {
          console.error(
            "Frame send error:",
            err.message
          );
        }

      } finally {
        frameInProgressRef.current = false;
      }
    };

    const interval = setInterval(sendFrame, 2000);

    return () => {
      active = false;
      clearInterval(interval);
      controller?.abort();
    };

  }, [examStarted, submitted, id, recordViolation]);

  /* ===============================
     Handle Answer
  =============================== */

  const handleAnswer = (qIndex, value) => {
    if (
      submittingRef.current ||
      completedRef.current ||
      Date.now() >= deadlineRef.current
    ) {
      return;
    }

    const updatedAnswers = {
      ...answersRef.current,
      [qIndex]: value,
    };

    answersRef.current = updatedAnswers;
    setAnswers(updatedAnswers);
  };

  /* ===============================
     Loading Screen
  =============================== */

  if (!exam) {
    return <p>Checking exam access...</p>;
  }

  /* ===============================
     Start Screen
  =============================== */

  if (!examStarted) {
    return (
      <div className="start-screen">
        <h2>{exam.title}</h2>

        <p>Duration: {exam.duration} minutes</p>

        <button
          className="start-btn"
          onClick={startExam}
          disabled={starting}
        >
          {starting ? "Starting..." : "Start Exam"}
        </button>
      </div>
    );
  }

  /* ===============================
     Exam Interface
  =============================== */

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const answersDisabled =
    submitted || timeLeft === 0;

  return (
    <div className="exam-container">
      <div className="exam-section">
        <div className="exam-header">
          <h2>{exam.title}</h2>

          <div className="exam-timer">
            {minutes}:{seconds.toString().padStart(2, "0")}
          </div>
        </div>

        <p>Violations: {violations}</p>

        {timeLeft === 0 && (
          <p role="status">
            Time is up. Answers are locked.
            {submitted
              ? " Submitting examination..."
              : " Please retry submission if it failed."}
          </p>
        )}

        {exam.questions?.map((q, index) => (
          <div key={index} className="question-card">
            <div>
              {index + 1}.{" "}
              <MathText text={q.question} />{" "}
              ({q.marks || 1} marks)
            </div>

            {exam.type === "quiz" &&
              q.options?.map((opt, i) => (
                <label key={i}>
                  <input
                    type="radio"
                    name={`q-${index}`}
                    checked={answers[index] === i}
                    disabled={answersDisabled}
                    onChange={() =>
                      handleAnswer(index, i)
                    }
                  />

                  <MathText text={opt} />
                </label>
              ))}

            {exam.type === "descriptive" && (
              <textarea
                rows="4"
                value={answers[index] || ""}
                disabled={answersDisabled}
                onChange={(e) =>
                  handleAnswer(index, e.target.value)
                }
              />
            )}
          </div>
        ))}

        <button
          className="submit-btn"
          onClick={() => handleSubmit(false)}
          disabled={submitted}
        >
          {submitted
            ? "Submitting..."
            : timeLeft === 0
              ? "Retry Submission"
              : "Submit Exam"}
        </button>
      </div>

      <div className="webcam-section">
        <h3>Live Monitoring</h3>

        {cameraError && (
          <p role="alert">{cameraError}</p>
        )}

        <div className="webcam-container">
          <Webcam
            ref={webcamRef}
            audio={false}
            playsInline
            screenshotFormat="image/jpeg"
            width={640}
            height={480}
            onUserMedia={() => setCameraError("")}
            onUserMediaError={() =>
              setCameraError(
                "Camera unavailable. Please check camera permissions."
              )
            }
            videoConstraints={{
              width: 640,
              height: 480,
              facingMode: "user",
            }}
          />

          <canvas
            ref={canvasRef}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              pointerEvents: "none",
            }}
          />
        </div>
      </div>
    </div>
  );
}

export default ExamPage;

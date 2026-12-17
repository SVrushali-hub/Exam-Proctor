import { API_URL } from "../config";
import { useState, useEffect } from "react";
import "../styles/CreateExamModal.css";
import MathText from "./MathText";
function emptyQuestion(type) {
  return {
    question: "",
    marks: 1,
    options: type === "quiz" ? ["", "", "", ""] : [],
    correctAnswer: type === "quiz" ? 0 : null,
  };
}

function CreateExamModal({ code, onClose, onCreated }) {
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState(30);
  const [headerImage, setHeaderImage] = useState(null);
  const [headerPreview, setHeaderPreview] = useState("");

  const [examType, setExamType] = useState("quiz");
  const [mode, setMode] = useState("manual");

  // AI generation states
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [count, setCount] = useState(5);

  const [aiMarks, setAiMarks] = useState(
    Array(5).fill(1)
  );

  const [equalMarks, setEqualMarks] = useState(1);
  const [generated, setGenerated] = useState(false);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");

  const [questions, setQuestions] = useState([
    emptyQuestion("quiz"),
  ]);

  const busy = loading || saving;

  // Local university header preview
  useEffect(() => {
    if (!headerImage) {
      setHeaderPreview("");
      return;
    }

    const url = URL.createObjectURL(headerImage);
    setHeaderPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [headerImage]);

  const totalMarks = questions.reduce(
    (sum, q) => sum + (Number(q.marks) || 0),
    0
  );

  const aiTotalMarks = aiMarks.reduce(
    (sum, mark) => sum + (Number(mark) || 0),
    0
  );

  const validMarks = (value) =>
    String(value).trim() !== "" &&
    Number.isFinite(Number(value)) &&
    Number(value) > 0 &&
    Number(value) <= 100;

  const changeMode = (newMode) => {
    if (newMode === mode || busy) return;

    if (
      questions.some((q) => q.question.trim()) &&
      !window.confirm(
        "Changing creation mode will reset the current questions. Continue?"
      )
    ) {
      return;
    }

    setMode(newMode);
    setGenerated(false);
    setQuestions([emptyQuestion(examType)]);
    setPreview(false);
    setError("");
  };

  const changeExamType = (newType) => {
    if (newType === examType || busy) return;

    if (
      questions.some((q) => q.question.trim()) &&
      !window.confirm(
        "Changing exam type will reset all questions. Continue?"
      )
    ) {
      return;
    }

    setExamType(newType);
    setQuestions([emptyQuestion(newType)]);
    setGenerated(false);
    setPreview(false);
    setError("");
  };

  const handleCountChange = (value) => {
    setCount(value);

    const n = Number(value);

    if (
      Number.isInteger(n) &&
      n >= 1 &&
      n <= 30
    ) {
      setAiMarks((previous) =>
        Array.from(
          { length: n },
          (_, i) => previous[i] ?? 1
        )
      );
    }
  };

  const handleAiMarksChange = (index, value) => {
    setAiMarks((previous) =>
      previous.map((mark, i) =>
        i === index ? value : mark
      )
    );
  };

  const applyEqualMarks = () => {
    if (!validMarks(equalMarks)) {
      setError("Enter valid marks between 0 and 100, excluding 0.");
      return;
    }

    setAiMarks((previous) =>
      previous.map(() => Number(equalMarks))
    );

    setError("");
  };

  const updateQuestion = (index, field, value) => {
    setQuestions((previous) =>
      previous.map((q, i) =>
        i === index
          ? { ...q, [field]: value }
          : q
      )
    );
  };

  const handleOptionChange = (qi, oi, value) => {
    setQuestions((previous) =>
      previous.map((q, index) =>
        index === qi
          ? {
              ...q,
              options: q.options.map((option, i) =>
                i === oi ? value : option
              ),
            }
          : q
      )
    );
  };

  const addQuestion = () => {
    setQuestions((previous) => [
      ...previous,
      emptyQuestion(examType),
    ]);
  };

  const removeQuestion = (index) => {
    if (questions.length === 1) return;

    setQuestions((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  const validateDetails = () => {
    if (!title.trim()) {
      return "Please enter the exam title";
    }

    if (
      !Number.isInteger(Number(duration)) ||
      Number(duration) <= 0
    ) {
      return "Enter a valid exam duration";
    }

    if (headerImage && headerImage.size > 2 * 1024 * 1024) {
      return "University header image must be under 2 MB";
    }

    return "";
  };

  const validatePaper = () => {
    const detailsError = validateDetails();

    if (detailsError) return detailsError;

    if (mode === "ai" && !generated) {
      return "Generate questions before previewing";
    }

    if (!questions.length) {
      return "Add at least one question";
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];

      if (!q.question.trim()) {
        return `Enter Question ${i + 1}`;
      }

      if (!validMarks(q.marks)) {
        return `Enter valid marks for Question ${i + 1}`;
      }

      if (examType === "quiz") {
        if (
          !Array.isArray(q.options) ||
          q.options.length !== 4 ||
          q.options.some((option) => !option.trim())
        ) {
          return `Complete all options for Question ${i + 1}`;
        }

        if (
          !Number.isInteger(Number(q.correctAnswer)) ||
          Number(q.correctAnswer) < 0 ||
          Number(q.correctAnswer) > 3
        ) {
          return `Select the correct answer for Question ${i + 1}`;
        }
      }
    }

    return "";
  };

  // Generate draft only
  const generateAIExam = async () => {
    if (busy) return;

    setError("");

    const detailsError = validateDetails();

    if (detailsError) {
      setError(detailsError);
      return;
    }

    if (!subject.trim() || !topic.trim()) {
      setError("Please enter subject and topic");
      return;
    }

    const n = Number(count);

    if (
      !Number.isInteger(n) ||
      n < 1 ||
      n > 30
    ) {
      setError("Enter between 1 and 30 questions");
      return;
    }

    if (
      aiMarks.length !== n ||
      aiMarks.some((mark) => !validMarks(mark))
    ) {
      setError("Assign valid marks to every question");
      return;
    }

    if (
      generated &&
      !window.confirm(
        "Regenerating will replace your current questions and edits. Continue?"
      )
    ) {
      return;
    }

    try {
      setLoading(true);

      const token = localStorage.getItem("token");

      const res = await fetch(
        `${API_URL}/api/ai/generate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            subject: subject.trim(),
            topic: topic.trim(),
            difficulty,
            count: n,
            type: examType,
            classCode: code,
            marks: aiMarks.map(Number),
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || "AI generation failed"
        );
      }

      if (
        !Array.isArray(data.questions) ||
        data.questions.length !== n
      ) {
        throw new Error("Invalid generated question paper");
      }

      setQuestions(data.questions);
      setGenerated(true);
      setPreview(false);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Preview without saving
  const openPreview = () => {
    const validationError = validatePaper();

    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setPreview(true);
  };

  // Save only after final confirmation
  const handleSubmit = async () => {
    if (busy || !preview) return;

    const validationError = validatePaper();

    if (validationError) {
      setError(validationError);
      return;
    }

    if (
      !window.confirm(
        "Create and publish this examination?"
      )
    ) {
      return;
    }

    try {
      setSaving(true);
      setError("");

      const formData = new FormData();

      const normalizedQuestions = questions.map((q) => ({
        question: q.question.trim(),
        marks: Number(q.marks),
        options:
          examType === "quiz"
            ? q.options.map((option) => option.trim())
            : [],
        correctAnswer:
          examType === "quiz"
            ? Number(q.correctAnswer)
            : null,
      }));

      formData.append("title", title.trim());
      formData.append("classCode", code);
      formData.append("type", examType);
      formData.append("duration", Number(duration));

      formData.append(
        "questions",
        JSON.stringify(normalizedQuestions)
      );

      if (headerImage) {
        formData.append("headerImage", headerImage);
      }

      const token = localStorage.getItem("token");

      const res = await fetch(
        `${API_URL}/api/exams/create`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || "Failed to create exam"
        );
      }

      onCreated();
      onClose();

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    if (busy) return;

    if (
      questions.some((q) => q.question.trim()) &&
      !window.confirm(
        "Discard this unsaved question paper?"
      )
    ) {
      return;
    }

    onClose();
  };

  return (
    <div className="exam-modal-overlay">
      <div
        className="exam-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Create examination"
      >
        <div className="modal-header">
          <h2>
            {preview
              ? "Question Paper Preview"
              : "Create Exam"}
          </h2>

          <button
            className="close-btn"
            onClick={handleClose}
            disabled={busy}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="exam-form-error" role="alert">
            {error}
          </div>
        )}

        {preview ? (
          <>
            <div className="draft-paper">

              {headerPreview && (
                <img
                  className="draft-header-image"
                  src={headerPreview}
                  alt="University header"
                />
              )}

              <div className="draft-paper-title">
                <h2>{title}</h2>

                {subject && mode === "ai" && (
                  <p>{subject}</p>
                )}

                <span className="draft-indicator">
                  Unsaved Draft
                </span>
              </div>

              <div className="draft-paper-info">
                <span>Duration: {duration} minutes</span>
                <span>Type: {examType}</span>
                <strong>Total Marks: {totalMarks}</strong>
              </div>

              <hr />

              {questions.map((q, index) => (
                <div
                  className="draft-question"
                  key={index}
                >
                  <div className="draft-question-heading">
                    <strong>
                      {index + 1}. <MathText text={q.question} />
                    </strong>

                    <span>
                      {q.marks} marks
                    </span>
                  </div>

                  {examType === "quiz" && (
                    <div className="draft-options">
                      {q.options.map((option, i) => (
                        <div
                          key={i}
                          className={
                            Number(q.correctAnswer) === i
                              ? "draft-correct-option"
                              : ""
                          }
                        >
                          {String.fromCharCode(65 + i)}.
                          {" "}<MathText text={option} />

                          {Number(q.correctAnswer) === i
                            && " ✓"}
                        </div>
                      ))}
                    </div>
                  )}

                  {examType === "descriptive" && (
                    <div className="draft-answer-space">
                      Student answer space
                    </div>
                  )}
                </div>
              ))}
            </div>

            <p className="exam-help-text">
              Review the questions, marks and correct
              answers before publishing.
            </p>

            <div className="modal-actions">
              <button
                className="secondary-btn"
                disabled={busy}
                onClick={() => {
                  setPreview(false);
                  setError("");
                }}
              >
                Edit Questions
              </button>

              <button
                className="primary-btn final-create-btn"
                onClick={handleSubmit}
                disabled={busy}
              >
                {saving ? "Creating..." : "Create Exam"}
              </button>

              <button
                className="secondary-btn"
                onClick={handleClose}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          </>
        ) : (
          <fieldset
            className="exam-editor-fieldset"
            disabled={busy}
          >
            <div className="exam-creation-mode">
              <button
                className={
                  mode === "manual"
                    ? "mode-btn selected-mode"
                    : "mode-btn"
                }
                onClick={() => changeMode("manual")}
              >
                Manual Creation
              </button>

              <button
                className={
                  mode === "ai"
                    ? "mode-btn selected-mode"
                    : "mode-btn"
                }
                onClick={() => changeMode("ai")}
              >
                Generate with AI
              </button>
            </div>

            <div className="exam-details">
              <div className="input-group">
                <label>Upload University Header</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) =>
                    setHeaderImage(
                      e.target.files[0] || null
                    )
                  }
                />
              </div>

              <div className="input-group">
                <label>Exam Title</label>
                <input
                  placeholder="e.g. Internal Assessment 1"
                  value={title}
                  onChange={(e) =>
                    setTitle(e.target.value)
                  }
                />
              </div>

              <div className="input-group">
                <label>Exam Type</label>
                <select
                  value={examType}
                  onChange={(e) =>
                    changeExamType(e.target.value)
                  }
                >
                  <option value="quiz">Quiz</option>
                  <option value="descriptive">
                    Descriptive
                  </option>
                </select>
              </div>

              <div className="input-group">
                <label>Duration (minutes)</label>
                <input
                  type="number"
                  min="1"
                  value={duration}
                  onChange={(e) =>
                    setDuration(e.target.value)
                  }
                />
              </div>

              {mode === "ai" && (
                <>
                  <div className="input-group">
                    <label>Subject</label>
                    <input
                      placeholder="e.g. Artificial Intelligence"
                      value={subject}
                      onChange={(e) =>
                        setSubject(e.target.value)
                      }
                    />
                  </div>

                  <div className="input-group">
                    <label>Topic</label>
                    <input
                      placeholder="e.g. Cognitive Systems"
                      value={topic}
                      onChange={(e) =>
                        setTopic(e.target.value)
                      }
                    />
                  </div>

                  <div className="input-group">
                    <label>Difficulty</label>
                    <select
                      value={difficulty}
                      onChange={(e) =>
                        setDifficulty(e.target.value)
                      }
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>

                  <div className="input-group">
                    <label>No. of Questions</label>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={count}
                      onChange={(e) =>
                        handleCountChange(e.target.value)
                      }
                    />
                  </div>
                </>
              )}
            </div>

            {mode === "ai" && (
              <div className="ai-marks-section">
                <h3>Assign Marks per Question</h3>

                <p className="exam-help-text">
                  AI will generate questions according
                  to the assigned marks and difficulty.
                </p>

                <div className="equal-marks-row">
                  <label>Same marks for all</label>

                  <input
                    type="number"
                    min="0.5"
                    max="100"
                    step="any"
                    value={equalMarks}
                    onChange={(e) =>
                      setEqualMarks(e.target.value)
                    }
                  />

                  <button
                    className="add-question-btn"
                    onClick={applyEqualMarks}
                  >
                    Apply to All
                  </button>
                </div>

                <div className="ai-marks-grid">
                  {aiMarks.map((mark, index) => (
                    <div
                      className="ai-mark-item"
                      key={index}
                    >
                      <label>
                        Question {index + 1}
                      </label>

                      <input
                        type="number"
                        min="0.5"
                        max="100"
                        step="any"
                        value={mark}
                        aria-label={`Marks for question ${index + 1}`}
                        onChange={(e) =>
                          handleAiMarksChange(
                            index,
                            e.target.value
                          )
                        }
                      />
                    </div>
                  ))}
                </div>

                <div className="exam-total-marks">
                  Assigned Total: {aiTotalMarks} marks
                </div>

                <button
                  className="primary-btn ai-generate-btn"
                  onClick={generateAIExam}
                  disabled={busy}
                >
                  {loading
                    ? "Generating Questions..."
                    : generated
                    ? "Regenerate Questions"
                    : "Generate Questions"}
                </button>

                {generated && (
                  <p className="exam-help-text">
                    Questions generated. You can edit
                    them below. Changes to the AI settings
                    apply when you regenerate.
                  </p>
                )}
              </div>
            )}

            {(mode === "manual" || generated) && (
              <div className="questions-section">
                <h3>
                  {mode === "ai"
                    ? "Generated Questions — Editable"
                    : "Questions"}
                </h3>

                {questions.map((q, index) => (
                  <div
                    className="question-card"
                    key={index}
                  >
                    <div className="question-header">
                      <span>
                        Question {index + 1}
                      </span>

                      <button
                        className="delete-btn"
                        disabled={questions.length === 1}
                        onClick={() =>
                          removeQuestion(index)
                        }
                      >
                        Delete
                      </button>
                    </div>

                    <textarea
                      placeholder="Enter question"
                      value={q.question}
                      onChange={(e) =>
                        updateQuestion(
                          index,
                          "question",
                          e.target.value
                        )
                      }
                    />

                    <div className="marks-row">
                      <label>Marks per question</label>

                      <input
                        type="number"
                        min="0.5"
                        max="100"
                        step="any"
                        value={q.marks}
                        onChange={(e) =>
                          updateQuestion(
                            index,
                            "marks",
                            e.target.value
                          )
                        }
                      />
                    </div>

                    {examType === "quiz" && (
                      <>
                        <div className="options-grid">
                          {q.options.map((option, i) => (
                            <input
                              key={i}
                              placeholder={`Option ${i + 1}`}
                              value={option}
                              onChange={(e) =>
                                handleOptionChange(
                                  index,
                                  i,
                                  e.target.value
                                )
                              }
                            />
                          ))}
                        </div>

                        <div className="input-group">
                          <label>Correct Answer</label>

                          <select
                            className="correct-select"
                            value={q.correctAnswer}
                            onChange={(e) =>
                              updateQuestion(
                                index,
                                "correctAnswer",
                                Number(e.target.value)
                              )
                            }
                          >
                            <option value={0}>
                              Option 1
                            </option>
                            <option value={1}>
                              Option 2
                            </option>
                            <option value={2}>
                              Option 3
                            </option>
                            <option value={3}>
                              Option 4
                            </option>
                          </select>
                        </div>
                      </>
                    )}
                  </div>
                ))}

                <button
                  className="add-question-btn"
                  onClick={addQuestion}
                >
                  + Add Question
                </button>

                <div className="exam-total-marks">
                  Question Paper Total: {totalMarks} marks
                </div>
              </div>
            )}

            <div className="modal-actions">
              <button
                className="primary-btn preview-exam-btn"
                onClick={openPreview}
                disabled={
                  busy ||
                  (mode === "ai" && !generated)
                }
              >
                Preview Question Paper
              </button>

              <button
                className="secondary-btn"
                onClick={handleClose}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          </fieldset>
        )}
      </div>
    </div>
  );
}

export default CreateExamModal;

const express = require("express");
const router = express.Router();
const axios = require("axios");

const Violation = require("../models/Violation");
const Student = require("../models/Student");
const Exam = require("../models/Exam");
const ExamAttempt = require("../models/ExamAttempt");
const Class = require("../models/Class");

const { protect } = require("../middleware/authMiddleware");

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const MAX_BASE64_LENGTH =
  Math.ceil(MAX_IMAGE_BYTES / 3) * 4;

// ==========================
// Validate MongoDB ID
// ==========================

function isValidId(id) {
  return (
    typeof id === "string" &&
    /^[a-fA-F0-9]{24}$/.test(id)
  );
}

// ==========================
// Validate Webcam Image
// ==========================

function isValidImage(image) {
  if (
    typeof image !== "string" ||
    image.length === 0 ||
    image.length > MAX_BASE64_LENGTH
  ) {
    return false;
  }

  if (
    image.length % 4 !== 0 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(image)
  ) {
    return false;
  }

  const buffer = Buffer.from(image, "base64");

  if (
    buffer.length < 4 ||
    buffer.length > MAX_IMAGE_BYTES
  ) {
    return false;
  }

  return (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff &&
    buffer[buffer.length - 2] === 0xff &&
    buffer[buffer.length - 1] === 0xd9
  );
}

// ==========================
// Process Webcam Frame
// ==========================

router.post("/frame", protect, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Only students can submit exam frames",
      });
    }

    const { examId, image } = req.body || {};

    if (!isValidId(examId)) {
      return res.status(400).json({
        message: "Invalid exam ID",
      });
    }

    if (!isValidImage(image)) {
      return res.status(400).json({
        message: "Invalid JPEG image or image exceeds 2 MB",
      });
    }

    const student = await Student.findById(
      req.user.id
    ).select("_id name");

    if (!student) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    const studentId = student._id;
    const studentName = student.name;

    // Verify exam exists

    const exam = await Exam.findById(examId)
      .select("_id classCode");

    if (!exam) {
      return res.status(404).json({
        message: "Exam not found",
      });
    }

    // Verify classroom membership

    const enrolled = await Class.exists({
      code: exam.classCode,
      students: studentId,
    });

    if (!enrolled) {
      return res.status(403).json({
        message: "You are not enrolled in this classroom",
      });
    }

    // Reject completed examinations

    const existingAttempt = await ExamAttempt.exists({
      examId,
      studentId,
    });

    if (existingAttempt) {
      return res.status(409).json({
        message: "This examination has already been submitted",
      });
    }

    // ==========================
    // ML Detection
    // ==========================

    if (!process.env.ML_API_KEY) {
      console.error("ML_API_KEY is not configured");

      return res.status(503).json({
        message: "Monitoring service unavailable",
      });
    }

    const ml = await axios.post(
      `${process.env.ML_URL || "http://localhost:8000"}/detect`,
      { image },
      {
        timeout: 60000,
        headers: {
          "x-api-key": process.env.ML_API_KEY,
        },
      }
    );

    const result = ml.data;

    if (
      !result ||
      typeof result !== "object" ||
      result.error
    ) {
      throw new Error("Invalid ML detection response");
    }

    // Check whether exam was submitted
    // while ML detection was processing.

    const completedAttempt = await ExamAttempt.exists({
      examId,
      studentId,
    });

    if (completedAttempt) {
      return res.status(409).json({
        message: "This examination has already been submitted",
      });
    }

    // ==========================
    // Save Violation Evidence
    // ==========================

    if (result.violation === true) {
      try {
        await Violation.create({
          examId,
          studentId,
          studentName,

          type: result.type || null,

          violations: Array.isArray(result.violations)
            ? result.violations
            : [],

          direction: result.direction || "",
          gaze: result.gaze || "",

          objects: Array.isArray(result.objects)
            ? result.objects
            : [],

          num_faces: result.num_faces || 0,

          snapshot: image,

          timestamp: new Date(),
          isSubmitted: false,
          submittedAt: null,
        });

      } catch (saveErr) {
        console.error(
          "Violation save error:",
          saveErr.name
        );
      }
    }

    // ==========================
    // Return Detection Results
    // ==========================

    return res.json({
      boxes: Array.isArray(result.boxes)
        ? result.boxes
        : [],

      violation: result.violation === true,

      violations: Array.isArray(result.violations)
        ? result.violations
        : [],

      type: result.type || null,
      num_faces: result.num_faces || 0,
      direction: result.direction || "",
      gaze: result.gaze || "",

      objects: Array.isArray(result.objects)
        ? result.objects
        : [],
    });

  } catch (err) {
    console.error(
      "Proctoring request failed:",
      err.code || err.name
    );

    return res.status(500).json({
      message: "Unable to process monitoring frame",
      boxes: [],
      violation: false,
      violations: [],
      type: null,
      num_faces: 0,
      direction: "",
      gaze: "",
      objects: [],
    });
  }
});

module.exports = router;

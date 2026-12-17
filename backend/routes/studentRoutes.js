const express = require("express");

const { protect } = require("../middleware/authMiddleware");
const { isValidId } = require("../middleware/classAccess");

const Class = require("../models/Class");
const ExamAttempt = require("../models/ExamAttempt");

const router = express.Router();

/* =========================
   GET STUDENT CLASSES
========================= */

router.get("/classes", protect, async (req, res) => {
  try {
    if (
      req.user.role !== "student" ||
      !isValidId(req.user.id)
    ) {
      return res.status(403).json({
        message: "Access denied",
      });
    }

    const classes = await Class.find({
      students: req.user.id,
    }).populate("teacher", "name");

    res.json({
      classes: classes.map((cls) => ({
        _id: cls._id,
        title: cls.title,
        subject: cls.subject,
        code: cls.code,
        teacherName: cls.teacher?.name || "Unknown",
        studentsCount: cls.students.length,
      })),
    });

  } catch (error) {
    console.error("GET STUDENT CLASSES ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch classrooms",
    });
  }
});

/* =========================
   JOIN CLASS
========================= */

router.post("/join", protect, async (req, res) => {
  try {
    if (
      req.user.role !== "student" ||
      !isValidId(req.user.id)
    ) {
      return res.status(403).json({
        message: "Access denied",
      });
    }

    const { code } = req.body || {};

    if (typeof code !== "string") {
      return res.status(400).json({
        message: "Invalid class code",
      });
    }

    const classCode = code.trim().toUpperCase();

    if (!/^[A-Z0-9]{6}$/.test(classCode)) {
      return res.status(400).json({
        message: "Enter a valid 6-character class code",
      });
    }

    const cls = await Class.findOneAndUpdate(
      {
        code: classCode,
        students: { $ne: req.user.id },
      },
      {
        $addToSet: {
          students: req.user.id,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).populate("teacher", "name");

    if (!cls) {
      const existingClass = await Class.exists({
        code: classCode,
      });

      if (!existingClass) {
        return res.status(404).json({
          message: "Invalid class code",
        });
      }

      return res.status(400).json({
        message: "Already joined this class",
      });
    }

    res.json({
      _id: cls._id,
      title: cls.title,
      subject: cls.subject,
      code: cls.code,
      teacherName: cls.teacher?.name || "Unknown",
      studentsCount: cls.students.length,
    });

  } catch (error) {
    console.error("JOIN CLASS ERROR:", error);

    res.status(500).json({
      message: "Failed to join classroom",
    });
  }
});

/* =========================
   GET STUDENT ATTEMPTS
========================= */

router.get("/attempts", protect, async (req, res) => {
  try {
    if (
      req.user.role !== "student" ||
      !isValidId(req.user.id)
    ) {
      return res.status(403).json({
        message: "Access denied",
      });
    }

    const attempts = await ExamAttempt.find({
      studentId: req.user.id,
    }).populate("examId");

    res.json(attempts);

  } catch (error) {
    console.error("FETCH ATTEMPTS ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch exam results",
    });
  }
});

module.exports = router;
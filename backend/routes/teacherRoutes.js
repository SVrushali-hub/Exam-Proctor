const express = require("express");
const crypto = require("crypto");

const { protect } = require("../middleware/authMiddleware");
const { isValidId } = require("../middleware/classAccess");

const Class = require("../models/Class");
const Exam = require("../models/Exam");
const StreamPost = require("../models/StreamPost");

const router = express.Router();

/* =========================
   GENERATE CLASS CODE
========================= */

const generateClassCode = () => {
  const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

  return Array.from(
    { length: 6 },
    () => characters[crypto.randomInt(characters.length)]
  ).join("");
};

/* =========================
   GET TEACHER CLASSES
========================= */

router.get("/classes", protect, async (req, res) => {
  try {
    if (
      req.user.role !== "teacher" ||
      !isValidId(req.user.id)
    ) {
      return res.status(403).json({
        message: "Access denied",
      });
    }

    const classes = await Class.find({
      teacher: req.user.id,
    });

    res.json({ classes });

  } catch (error) {
    console.error("GET TEACHER CLASSES ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch classrooms",
    });
  }
});

/* =========================
   CREATE CLASS
========================= */

router.post("/classes", protect, async (req, res) => {
  try {
    if (
      req.user.role !== "teacher" ||
      !isValidId(req.user.id)
    ) {
      return res.status(403).json({
        message: "Access denied",
      });
    }

    const { title, subject } = req.body || {};

    if (
      typeof title !== "string" ||
      typeof subject !== "string" ||
      !title.trim() ||
      !subject.trim()
    ) {
      return res.status(400).json({
        message: "Class name and subject are required",
      });
    }

    if (
      title.trim().length > 100 ||
      subject.trim().length > 100
    ) {
      return res.status(400).json({
        message: "Class name and subject must not exceed 100 characters",
      });
    }

    for (let attempt = 0; attempt < 10; attempt++) {
      const code = generateClassCode();

      const [existingClass, existingExam, existingPost] =
        await Promise.all([
          Class.exists({ code }),
          Exam.exists({ classCode: code }),
          StreamPost.exists({ classCode: code }),
        ]);

      if (existingClass || existingExam || existingPost) {
        continue;
      }

      try {
        const newClass = await Class.create({
          title: title.trim(),
          subject: subject.trim(),
          code,
          teacher: req.user.id,
          students: [],
        });

        return res.status(201).json(newClass);

      } catch (error) {
        if (error.code === 11000) {
          continue;
        }

        throw error;
      }
    }

    return res.status(503).json({
      message: "Unable to generate a classroom code. Please try again.",
    });

  } catch (error) {
    console.error("CREATE CLASS ERROR:", error);

    res.status(500).json({
      message: "Failed to create classroom",
    });
  }
});

/* =========================
   DELETE CLASS
========================= */

router.delete("/classes/:id", protect, async (req, res) => {
  try {
    if (
      req.user.role !== "teacher" ||
      !isValidId(req.user.id)
    ) {
      return res.status(403).json({
        message: "Access denied",
      });
    }

    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid classroom ID",
      });
    }

    const deletedClass = await Class.findOneAndDelete({
      _id: req.params.id,
      teacher: req.user.id,
    });

    if (!deletedClass) {
      return res.status(404).json({
        message: "Classroom not found or access denied",
      });
    }

    res.json({
      message: "Class deleted successfully",
    });

  } catch (error) {
    console.error("DELETE CLASS ERROR:", error);

    res.status(500).json({
      message: "Failed to delete classroom",
    });
  }
});

module.exports = router;
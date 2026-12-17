const express = require("express");
const router = express.Router();
const cloudinary = require("../config/cloudinary");
const Exam = require("../models/Exam");
const ExamAttempt = require("../models/ExamAttempt");
const upload = require("../middleware/upload");
const bcrypt = require("bcryptjs");
const Teacher = require("../models/Teacher");
const { protect } = require("../middleware/authMiddleware");
const { markViolationsSubmitted } = require("../controllers/violationController");
const Class = require("../models/Class");
const PASS_PERCENTAGE = 40;
async function hasClassAccess(classCode, user) {
  if (!user?.id) return false;

  if (user.role === "teacher") {
    return Boolean(
      await Class.exists({
        code: classCode,
        teacher: user.id,
      })
    );
  }

  if (user.role === "student") {
    return Boolean(
      await Class.exists({
        code: classCode,
        students: user.id,
      })
    );
  }

  return false;
}

function isValidId(id) {
  return typeof id === "string" &&
    /^[a-fA-F0-9]{24}$/.test(id);
}
function calculateResultStatus(score, totalMarks) {
  if (totalMarks <= 0) return "pending";

  return (score / totalMarks) * 100 >= PASS_PERCENTAGE
    ? "pass"
    : "fail";
}

function hasSavedGrades(attempt) {
  return (
    attempt.resultStatus !== "pending" ||
    Object.keys(attempt.marksGiven || {}).length > 0
  );
}
/* =============================
   Create Exam
============================= */

router.post(
  "/create",
  protect,

  (req, res, next) => {
    if (req.user.role !== "teacher") {
      return res.status(403).json({
        message: "Only teachers can create exams"
      });
    }
    next();
  },

  upload.single("headerImage"),

  async (req, res) => {
    try {
      const { title, classCode, type, duration } = req.body;

// Verify classroom ownership
const classroom = await Class.findOne({
  code: classCode,
  teacher: req.user.id
});

if (!classroom) {
  return res.status(403).json({
    message: "You are not authorized to create exams in this classroom"
  });
}

if (
  typeof title !== "string" ||
  !title.trim() ||
  !["quiz", "descriptive"].includes(type) ||
  !Number.isInteger(Number(duration)) ||
  Number(duration) <= 0
) {
  return res.status(400).json({
    message: "Invalid examination details"
  });
}

let questions;

try {
  questions = JSON.parse(req.body.questions || "[]");
} catch {
  return res.status(400).json({
    message: "Invalid question data"
  });
}

if (!Array.isArray(questions) || questions.length === 0) {
  return res.status(400).json({
    message: "At least one question is required"
  });
}

for (let i = 0; i < questions.length; i++) {
  const q = questions[i];

  if (
    !q ||
    typeof q.question !== "string" ||
    !q.question.trim() ||
    typeof q.marks !== "number" ||
    !Number.isFinite(q.marks) ||
    q.marks <= 0 ||
    q.marks > 100
  ) {
    return res.status(400).json({
      message: `Invalid question or marks for Question ${i + 1}`
    });
  }

  if (type === "quiz") {
    if (
      !Array.isArray(q.options) ||
      q.options.length !== 4 ||
      q.options.some(
        (option) =>
          typeof option !== "string" ||
          !option.trim()
      ) ||
      !Number.isInteger(q.correctAnswer) ||
      q.correctAnswer < 0 ||
      q.correctAnswer > 3
    ) {
      return res.status(400).json({
        message: `Invalid options for Question ${i + 1}`
      });
    }
  } else {
    q.options = [];
    q.correctAnswer = null;
  }
}

      let headerImage = null;

      if (req.file) {
        const result = await new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: "exam-proctor/university-headers",
              resource_type: "image"
            },
            (error, result) => {
              if (error) {
                reject(error);
              } else {
                resolve(result);
              }
            }
          );

          stream.end(req.file.buffer);
        });

        headerImage = result.secure_url;
      }

      const exam = new Exam({
        title,
        classCode,
        type,
        duration,
        headerImage,
        questions
      });

      await exam.save();

      res.json(exam);

    } catch (error) {
      console.error("Create exam error:", error);

      res.status(500).json({
        message: "Failed to create exam"
      });
    }
  }
);
// router.post(
//   "/create",
//   upload.single("headerImage"),
//   async (req, res) => {

//     try {

//       const { title, classCode, type, duration } = req.body;

//       /* parse questions from FormData */
//       const questions = JSON.parse(req.body.questions || "[]");

//       const exam = new Exam({
//         title,
//         classCode,
//         type,
//         duration,
//         headerImage: req.file
//           ? `/uploads/${req.file.filename}`
//           : null,
//         questions
//       });

//       await exam.save();

//       res.json(exam);

//     } catch (error) {

//       console.error("Create exam error:", error);
//       res.status(500).json({ message: error.message });

//     }

//   }
// );


/* =============================
   Get Exams For Class
============================= */
router.get("/class/:classCode", protect, async (req, res) => {
  try {
    const { classCode } = req.params;

    const allowed = await hasClassAccess(
      classCode,
      req.user
    );

    if (!allowed) {
      return res.status(403).json({
        message: "You are not authorized to access this classroom",
      });
    }

    const exams = await Exam.find({ classCode })
      .select("title classCode type duration createdAt maxAttempts")
      .sort({ createdAt: -1 });

    return res.json(exams);

  } catch (error) {
    console.error("Fetch exams error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch exams",
    });
  }
});

/* =============================
   Teacher Preview
============================= */

router.get("/:id", protect, async (req, res) => {
  try {
    if (req.user.role !== "teacher") {
      return res.status(403).json({
        message: "Only teachers can preview exam papers",
      });
    }

    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid exam ID",
      });
    }

    const exam = await Exam.findById(req.params.id);

    if (!exam) {
      return res.status(404).json({
        message: "Exam not found",
      });
    }

    const allowed = await hasClassAccess(
      exam.classCode,
      req.user
    );

    if (!allowed) {
      return res.status(403).json({
        message: "You are not authorized to preview this exam",
      });
    }

    return res.json(exam);

  } catch (error) {
    console.error("Exam preview error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch exam",
    });
  }
});

/* =============================
   Student Attempt
============================= */
router.get("/exam/:id", protect, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Only students can attempt exams",
      });
    }

    const examId = req.params.id;
    const studentId = req.user.id;

    if (!isValidId(examId)) {
      return res.status(400).json({
        message: "Invalid exam ID",
      });
    }

    const exam = await Exam.findById(examId)
      .select("-questions.correctAnswer");

    if (!exam) {
      return res.status(404).json({
        message: "Exam not found",
      });
    }

    const allowed = await hasClassAccess(
      exam.classCode,
      req.user
    );

    if (!allowed) {
      return res.status(403).json({
        message: "You are not enrolled in this classroom",
      });
    }

    const existingAttempt = await ExamAttempt.findOne({
      examId,
      studentId,
    }).select("_id");

    if (existingAttempt) {
      return res.status(403).json({
        message: "You have already attempted this exam",
        attemptId: existingAttempt._id,
      });
    }

    return res.json(exam);

  } catch (error) {
    console.error("Student exam error:", error.message);

    return res.status(500).json({
      message: "Unable to load examination",
    });
  }
});

/* =============================
   Submit Exam
============================= */
router.post("/submit", protect, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Only students can submit exams",
      });
    }

    const {
      examId,
      answers = {},
      violations = 0,
    } = req.body || {};

    const studentId = req.user.id;

    if (!isValidId(examId)) {
      return res.status(400).json({
        message: "Invalid exam ID",
      });
    }

    if (
      !answers ||
      typeof answers !== "object" ||
      Array.isArray(answers)
    ) {
      return res.status(400).json({
        message: "Invalid answer data",
      });
    }

    if (
      !Number.isSafeInteger(violations) ||
      violations < 0
    ) {
      return res.status(400).json({
        message: "Invalid violation count",
      });
    }

    const exam = await Exam.findById(examId);

    if (!exam) {
      return res.status(404).json({
        message: "Exam not found",
      });
    }

    const allowed = await hasClassAccess(
      exam.classCode,
      req.user
    );

    if (!allowed) {
      return res.status(403).json({
        message: "You are not enrolled in this classroom",
      });
    }

    const existingAttempt = await ExamAttempt.findOne({
      examId,
      studentId,
    }).select("_id");

    if (existingAttempt) {
      return res.status(409).json({
        message: "You have already attempted this exam",
        attemptId: existingAttempt._id,
      });
    }

    const normalizedAnswers = {};
    const marksGiven = {};

    let totalScore = 0;

    /* VALIDATE ANSWERS */

    for (const key of Object.keys(answers)) {
      if (
        !/^(0|[1-9]\d*)$/.test(key) ||
        Number(key) >= exam.questions.length
      ) {
        return res.status(400).json({
          message: "Invalid question index",
        });
      }

      const question = exam.questions[Number(key)];
      const answer = answers[key];

      if (exam.type === "quiz") {
        if (
          !Number.isInteger(answer) ||
          answer < 0 ||
          answer >= question.options.length
        ) {
          return res.status(400).json({
            message: `Invalid answer for Question ${Number(key) + 1}`,
          });
        }

        normalizedAnswers[key] = answer;

      } else {
        if (typeof answer !== "string") {
          return res.status(400).json({
            message: `Invalid answer for Question ${Number(key) + 1}`,
          });
        }

        normalizedAnswers[key] = answer;
      }
    }

    /* AUTOMATIC QUIZ GRADING */

    if (exam.type === "quiz") {
      exam.questions.forEach((question, index) => {
        const answer = normalizedAnswers[index];

        const isCorrect =
          Number.isInteger(answer) &&
          Number.isInteger(question.correctAnswer) &&
          answer === question.correctAnswer;

        const awardedMarks = isCorrect
          ? Number(question.marks || 0)
          : 0;

        marksGiven[index] = awardedMarks;
        totalScore += awardedMarks;
      });
    }

    const totalMarks = exam.questions.reduce(
      (sum, question) =>
        sum + Number(question.marks || 0),
      0
    );

    /* SAVE ATTEMPT */

    const attempt = new ExamAttempt({
      examId,
      studentId,
      answers: normalizedAnswers,
      violations,
      marksGiven,
      totalScore,
      resultStatus:
        exam.type === "quiz"
          ? calculateResultStatus(totalScore, totalMarks)
          : "pending",
    });

    await attempt.save();

    try {
      await markViolationsSubmitted(examId, studentId);
    } catch (error) {
      console.error(
        "Violation synchronization failed:",
        error.message
      );
    }

    return res.json({
      message: "Exam submitted",
      totalScore,
      attemptId: attempt._id,
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already attempted this exam",
      });
    }

    console.error("Exam submission error:", error.message);

    return res.status(500).json({
      message: "Failed to submit exam",
    });
  }
});
/* =============================
   GET EXAM RESULTS
============================= */

router.get("/results/:examId", protect, async (req, res) => {
  try {
    // Only teachers can view examination results
    if (req.user.role !== "teacher") {
      return res.status(403).json({
        message: "Only teachers can view exam results"
      });
    }

    const exam = await Exam.findById(req.params.examId);

    if (!exam) {
      return res.status(404).json({
        message: "Exam not found"
      });
    }

    // Verify classroom ownership
    const classroom = await Class.findOne({
      code: exam.classCode,
      teacher: req.user.id
    });

    if (!classroom) {
      return res.status(403).json({
        message: "You are not authorized to view these results"
      });
    }

    const attempts = await ExamAttempt.find({
      examId: exam._id
    })
      .populate("studentId", "name email rollNo department")
      .populate("examId");

    res.json(attempts);

  } catch (error) {
    console.error("GET RESULTS ERROR:", error.message);

    res.status(500).json({
      message: "Failed to fetch exam results"
    });
  }
});
/* =============================
   GET SINGLE ATTEMPT
============================= */

router.get("/attempt/:attemptId", protect, async (req, res) => {
  try {
    const attempt = await ExamAttempt.findById(
      req.params.attemptId
    )
      .populate("studentId", "name email rollNo department")
      .populate("examId");

    if (!attempt) {
      return res.status(404).json({
        message: "Attempt not found"
      });
    }

    if (!attempt.examId) {
      return res.status(404).json({
        message: "Exam not found"
      });
    }

    // Students can view only their own attempts
    if (req.user.role === "student") {
      if (
        !attempt.studentId ||
        String(attempt.studentId._id) !== String(req.user.id)
      ) {
        return res.status(403).json({
          message: "You are not authorized to view this attempt"
        });
      }
    }

    // Teachers can view attempts from their own classrooms
    else if (req.user.role === "teacher") {
      const classroom = await Class.findOne({
        code: attempt.examId.classCode,
        teacher: req.user.id
      });

      if (!classroom) {
        return res.status(403).json({
          message: "You are not authorized to view this attempt"
        });
      }
    }

    // Reject unsupported roles
    else {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    res.json(attempt);

  } catch (error) {
    console.error("GET ATTEMPT ERROR:", error.message);

    res.status(500).json({
      message: "Failed to fetch attempt"
    });
  }
});
/* =============================
   SAVE GRADING
============================= */

// router.post("/grade", protect, async (req, res) => {

//   // console.log("GRADE API HIT");
//   // console.log("REQ.USER:", req.user);
//   // console.log("BODY:", req.body);

//   try {

//     const { attemptId, marks, password } = req.body;
//     const teacherId = req.user.id;

//     if (!attemptId || !marks) {
//       return res.status(400).json({
//         message: "Invalid grading data"
//       });
//     }

//     // ✅ Find attempt
//     const attempt = await ExamAttempt.findById(attemptId);
//     // // console.log("ATTEMPT:", attempt);

//     if (!attempt) {
//       return res.status(404).json({
//         message: "Attempt not found"
//       });
//     }

//     // ✅ Get exam
//     const exam = await Exam.findById(attempt.examId);
//     // // console.log("EXAM:", exam);

//     if (!exam) {
//       return res.status(404).json({
//         message: "Exam not found"
//       });
//     }

//     // ==============================
//     // ✅ PER QUESTION VALIDATION (FIXED)
//     // ==============================
//     for (let index in marks) {

//       const i = Number(index); // 🔥 important fix

//       const given = Number(marks[index] || 0);

//       if (!exam.questions[i]) {
//         return res.status(400).json({
//           message: `Invalid question index ${i + 1}`
//         });
//       }

//       const maxMarks = Number(exam.questions[i].marks || 0);

//       console.log(`Q${i + 1}: given=${given}, max=${maxMarks}`);

//       if (given > maxMarks) {
//         return res.status(400).json({
//           message: `Marks for Question ${i + 1} cannot exceed ${maxMarks}`
//         });
//       }

//       if (given < 0) {
//         return res.status(400).json({
//           message: `Marks for Question ${i + 1} cannot be negative`
//         });
//       }
//     }
/* =============================
   SAVE GRADING
============================= */

router.post("/grade", protect, async (req, res) => {
  try {
    // Only teachers can grade examinations
    if (req.user.role !== "teacher") {
      return res.status(403).json({
        message: "Only teachers can grade examinations"
      });
    }

    const { attemptId, marks, password } = req.body;
    const teacherId = req.user.id;

    if (
      !attemptId ||
      !marks ||
      typeof marks !== "object" ||
      Array.isArray(marks)
    ) {
      return res.status(400).json({
        message: "Invalid grading data"
      });
    }

    // Find the student attempt
    const attempt = await ExamAttempt.findById(attemptId);

    if (!attempt) {
      return res.status(404).json({
        message: "Attempt not found"
      });
    }

    // Find the examination
    const exam = await Exam.findById(attempt.examId);

    if (!exam) {
      return res.status(404).json({
        message: "Exam not found"
      });
    }

    // Verify classroom ownership
    const classroom = await Class.findOne({
      code: exam.classCode,
      teacher: teacherId
    });

    if (!classroom) {
      return res.status(403).json({
        message: "You are not authorized to grade this exam"
      });
    }

    // Only descriptive exams require manual grading
    if (exam.type !== "descriptive") {
      return res.status(400).json({
        message: "Quiz examinations are automatically graded"
      });
    }

    // Preserve disqualification
    if (attempt.cheatingFlag) {
      return res.status(403).json({
        message: "This attempt has been disqualified"
      });
    }

    // Validate all question marks
    const normalizedMarks = {};
    let totalGiven = 0;
    let totalAllowed = 0;

    for (const key of Object.keys(marks)) {
      if (
        !/^(0|[1-9]\d*)$/.test(key) ||
        Number(key) >= exam.questions.length
      ) {
        return res.status(400).json({
          message: "Invalid question index"
        });
      }
    }

    for (let i = 0; i < exam.questions.length; i++) {
      const maxMarks = Number(exam.questions[i].marks || 0);
      const rawMark = marks[i];

      if (
        rawMark === undefined ||
        rawMark === null ||
        String(rawMark).trim() === ""
      ) {
        return res.status(400).json({
          message: `Enter marks for Question ${i + 1}`
        });
      }

      if (
        typeof rawMark !== "number" &&
        typeof rawMark !== "string"
      ) {
        return res.status(400).json({
          message: `Invalid marks for Question ${i + 1}`
        });
      }

      const given = Number(rawMark);

      if (
        !Number.isFinite(given) ||
        given < 0 ||
        given > maxMarks
      ) {
        return res.status(400).json({
          message:
            `Marks for Question ${i + 1} must be between 0 and ${maxMarks}`
        });
      }

      normalizedMarks[i] = given;
      totalGiven += given;
      totalAllowed += maxMarks;
    }

    // Require password when changing saved marks
    if (hasSavedGrades(attempt)) {
      if (!password) {
        return res.status(403).json({
          message: "Password required to change marks"
        });
      }

      const teacher = await Teacher.findById(teacherId);

      if (!teacher) {
        return res.status(403).json({
          message: "Teacher account not found"
        });
      }

      const valid = await bcrypt.compare(
        password,
        teacher.password
      );

      if (!valid) {
        return res.status(401).json({
          message: "Invalid password"
        });
      }
    }

    // Save marks and result status
    attempt.marksGiven = normalizedMarks;
    attempt.totalScore = totalGiven;

    attempt.resultStatus = calculateResultStatus(
      totalGiven,
      totalAllowed
    );

    await attempt.save();

    res.json({
      message: "Marks saved successfully",
      totalGiven,
      totalAllowed,
      resultStatus: attempt.resultStatus
    });

  } catch (error) {
    console.error("GRADE ERROR:", error.message);

    res.status(500).json({
      message: "Failed to save marks"
    });
  }
});
//     // ==============================
//     // ✅ TOTAL VALIDATION
//     // ==============================
//     const totalAllowed = exam.questions.reduce(
//       (sum, q) => sum + Number(q.marks || 0),
//       0
//     );

//     const totalGiven = Object.values(marks).reduce(
//       (sum, m) => sum + Number(m || 0),
//       0
//     );

//     if (totalGiven > totalAllowed) {
//       return res.status(400).json({
//         message: `Total marks cannot exceed ${totalAllowed}`
//       });
//     }

//     // ==============================
//     // ✅ PASSWORD CHECK (ONLY IF EDITING)
//     // ==============================
//     const alreadyGraded =
//       attempt.marksGiven &&
//       Object.values(attempt.marksGiven).some(m => Number(m) > 0);

//     console.log("ALREADY GRADED:", alreadyGraded);

//     if (alreadyGraded) {

//       if (!password) {
//         return res.status(403).json({
//           message: "Password required to change marks"
//         });
//       }

//       const teacher = await Teacher.findById(teacherId);
//       // console.log("TEACHER:", teacher);

//       if (teacher) {
//         const valid = await bcrypt.compare(
//           password,
//           teacher.password
//         );

//         if (!valid) {
//           return res.status(401).json({
//             message: "Invalid password"
//           });
//         }
//       } else {
//         console.log("Teacher not found — skipping password validation");
//       }
//     }

//     // ==============================
//     // ✅ SAVE MARKS
//     // ==============================
//     attempt.marksGiven = marks;

//     // 🔥 CRITICAL: update total score
//     attempt.totalScore = Object.values(marks).reduce(
//       (sum, m) => sum + Number(m || 0),
//       0
//     );

//     await attempt.save();

//     console.log("✅ MARKS SAVED");

//     res.json({
//       message: "Marks saved successfully",
//       totalGiven,
//       totalAllowed
//     });

//   } catch (error) {

//     console.log("GRADE ERROR:", error);

//     res.status(500).json({
//       message: error.message
//     });

//   }

// });

module.exports = router;
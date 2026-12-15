const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const teacherOnly = require("../middleware/teacherOnly");
const violationAccess = require("../middleware/violationAccess");

const {
  getViolationsByExam,
  getViolationsByClassCode,
  getViolationSummaryByClassCode,
  dismissViolation,
  takeActionOnViolation
} = require("../controllers/violationController");

// All violation report routes require teacher authentication
router.use(protect, teacherOnly);

// GET EXAM VIOLATIONS
router.get(
  "/exam/:examId",
  violationAccess,
  getViolationsByExam
);

// GET CLASS VIOLATIONS
router.get(
  "/class/:classCode",
  violationAccess,
  getViolationsByClassCode
);

// GET CLASS VIOLATION SUMMARY
router.get(
  "/class/:classCode/summary",
  violationAccess,
  getViolationSummaryByClassCode
);

// DISMISS VIOLATION
router.patch(
  "/:violationId/dismiss",
  violationAccess,
  dismissViolation
);

// TAKE ACTION ON VIOLATION
router.patch(
  "/:violationId/action",
  violationAccess,
  takeActionOnViolation
);

module.exports = router;
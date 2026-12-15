const Class = require("../models/Class");
const Exam = require("../models/Exam");
const Violation = require("../models/Violation");
const mongoose = require("mongoose");

const violationAccess = async (req, res, next) => {
  try {
    let classCode = req.params.classCode;

    // Find classroom using exam ID
    if (req.params.examId) {
      if (!mongoose.isValidObjectId(req.params.examId)) {
        return res.status(400).json({
          message: "Invalid exam ID"
        });
      }

      const exam = await Exam.findById(req.params.examId);

      if (!exam) {
        return res.status(404).json({
          message: "Exam not found"
        });
      }

      classCode = exam.classCode;
    }

    // Find classroom using violation ID
    if (req.params.violationId) {
      if (!mongoose.isValidObjectId(req.params.violationId)) {
        return res.status(400).json({
          message: "Invalid violation ID"
        });
      }

      const violation = await Violation.findById(
        req.params.violationId
      );

      if (!violation) {
        return res.status(404).json({
          message: "Violation not found"
        });
      }

      const exam = await Exam.findById(violation.examId);

      if (!exam) {
        return res.status(404).json({
          message: "Exam not found"
        });
      }

      classCode = exam.classCode;
    }

    // Verify classroom ownership
    const classroom = await Class.findOne({
      code: classCode,
      teacher: req.user.id
    });

    if (!classroom) {
      return res.status(403).json({
        message: "You do not have access to this classroom"
      });
    }

    next();

  } catch (error) {
    console.error("Violation access error:", error.message);

    res.status(500).json({
      message: "Failed to verify classroom access"
    });
  }
};

module.exports = violationAccess;
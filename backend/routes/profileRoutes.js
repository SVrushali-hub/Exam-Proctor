const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const multer = require("multer");

const router = express.Router();

const DEFAULT_AVATAR =
  "https://ui-avatars.com/api/?background=0D8ABC&color=fff&name=User";

/* ============================
   MULTER CONFIG
============================ */

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === "image/jpeg" ||
      file.mimetype === "image/png"
    ) {
      return cb(null, true);
    }

    cb(new Error("Only JPG and PNG images are allowed."));
  },
});

/* ============================
   HELPERS
============================ */

function getUserModel(role) {
  if (role === "student") return Student;
  if (role === "teacher") return Teacher;

  return null;
}

function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function formatProfile(user, role) {
  const profile = {
    role,
    profilePic: user.profilePic || DEFAULT_AVATAR,
    name: user.name,
    email: user.email,
  };

  if (role === "student") {
    profile.rollNo = user.rollNo;
    profile.department = user.department;
  }

  if (role === "teacher") {
    profile.employeeId = user.employeeId;
    profile.subject = user.subject;
  }

  return profile;
}

function handleProfileError(res, err) {
  if (err.code === 11000) {
    const field = Object.keys(
      err.keyPattern || err.keyValue || {}
    )[0];

    const messages = {
      email: "This email address is already registered.",
      rollNo: "This roll number is already registered.",
      employeeId: "This employee ID is already registered.",
    };

    return res.status(409).json({
      message: messages[field] || "This value already exists.",
    });
  }

  if (
    err.name === "ValidationError" ||
    err.name === "CastError"
  ) {
    return res.status(400).json({
      message: "Invalid profile details.",
    });
  }

  console.error("Profile operation failed:", err.name);

  return res.status(500).json({
    message: "Unable to complete profile request.",
  });
}

/* ============================
   VALIDATE PHOTO UPLOAD
============================ */

function handlePhotoUpload(req, res, next) {
  upload.single("profilePic")(req, res, (err) => {
    if (err) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          message: "Profile photo must not exceed 2 MB.",
        });
      }

      return res.status(400).json({
        message: "Upload one valid JPG or PNG image.",
      });
    }

    next();
  });
}

function hasValidImageSignature(file) {
  const buffer = file.buffer;

  if (!buffer || buffer.length === 0) {
    return false;
  }

  if (file.mimetype === "image/jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (file.mimetype === "image/png") {
    const pngSignature = Buffer.from([
      0x89, 0x50, 0x4e, 0x47,
      0x0d, 0x0a, 0x1a, 0x0a,
    ]);

    return (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(pngSignature)
    );
  }

  return false;
}

/* ============================
   GET MY PROFILE
============================ */

router.get("/me", protect, async (req, res) => {
  try {
    const Model = getUserModel(req.user.role);

    if (!Model) {
      return res.status(403).json({
        message: "Invalid user role.",
      });
    }

    const user = await Model.findById(
      req.user.id
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User account not found.",
      });
    }

    return res.json(
      formatProfile(user, req.user.role)
    );

  } catch (err) {
    return handleProfileError(res, err);
  }
});

/* ============================
   UPLOAD PROFILE PHOTO
============================ */

router.put(
  "/upload-photo",
  protect,
  handlePhotoUpload,
  async (req, res) => {
    try {
      const Model = getUserModel(req.user.role);

      if (!Model) {
        return res.status(403).json({
          message: "Invalid user role.",
        });
      }

      if (!req.file) {
        return res.status(400).json({
          message: "No image uploaded.",
        });
      }

      if (!hasValidImageSignature(req.file)) {
        return res.status(400).json({
          message: "The uploaded file is not a valid JPG or PNG image.",
        });
      }

      const base64Image =
        `data:${req.file.mimetype};base64,` +
        req.file.buffer.toString("base64");

      const user = await Model.findByIdAndUpdate(
        req.user.id,
        {
          $set: {
            profilePic: base64Image,
          },
        },
        {
          new: true,
          runValidators: true,
        }
      ).select("-password");

      if (!user) {
        return res.status(404).json({
          message: "User account not found.",
        });
      }

      return res.json({
        message: "Profile picture updated successfully.",
        profilePic: user.profilePic,
      });

    } catch (err) {
      return handleProfileError(res, err);
    }
  }
);

/* ============================
   UPDATE PROFILE DETAILS
============================ */

router.put("/update", protect, async (req, res) => {
  try {
    const role = req.user.role;
    const Model = getUserModel(role);

    if (!Model) {
      return res.status(403).json({
        message: "Invalid user role.",
      });
    }

    const body = req.body || {};

    const name = cleanText(body.name);
    const email = cleanText(body.email);

    if (!name || !email) {
      return res.status(400).json({
        message: "Name and email are required.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    const updates = {
      name,
      email,
    };

    /* STUDENT VALIDATION */

    if (role === "student") {
      const department = cleanText(body.department);

      const rawRollNo =
        typeof body.rollNo === "number"
          ? String(body.rollNo)
          : cleanText(body.rollNo);

      const rollNo = Number(rawRollNo);

      if (
        !/^\d+$/.test(rawRollNo) ||
        !Number.isSafeInteger(rollNo) ||
        rollNo <= 0
      ) {
        return res.status(400).json({
          message: "Roll number must be a positive whole number.",
        });
      }

      if (!department) {
        return res.status(400).json({
          message: "Department is required.",
        });
      }

      updates.rollNo = rollNo;
      updates.department = department;
    }

    /* TEACHER VALIDATION */

    if (role === "teacher") {
      const employeeId = cleanText(body.employeeId);
      const subject = cleanText(body.subject);

      if (!employeeId || !subject) {
        return res.status(400).json({
          message: "Employee ID and subject are required.",
        });
      }

      updates.email = email.toLowerCase();
      updates.employeeId = employeeId;
      updates.subject = subject;
    }

    /* SAVE VALIDATED DETAILS */

    const user = await Model.findByIdAndUpdate(
      req.user.id,
      {
        $set: updates,
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User account not found.",
      });
    }

    return res.json(
      formatProfile(user, role)
    );

  } catch (err) {
    return handleProfileError(res, err);
  }
});

module.exports = router;
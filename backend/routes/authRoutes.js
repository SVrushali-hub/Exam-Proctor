const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Student = require("../models/Student");
const Teacher = require("../models/Teacher");

const router = express.Router();

const validText = (value, max = 100) =>
  typeof value === "string" &&
  value.trim().length > 0 &&
  value.trim().length <= max;

const validEmail = (email) =>
  typeof email === "string" &&
  email.trim().length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

const validPassword = (password) =>
  typeof password === "string" &&
  password.length >= 8 &&
  Buffer.byteLength(password, "utf8") <= 72;

// ================= STUDENT REGISTER =================

router.post("/register/student", async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      rollNo,
      department,
    } = req.body || {};

    const normalizedRollNo =
      typeof rollNo === "string" ||
      typeof rollNo === "number"
        ? Number(rollNo)
        : NaN;

    if (
      !validText(name) ||
      !validEmail(email) ||
      !validPassword(password) ||
      !Number.isSafeInteger(normalizedRollNo) ||
      normalizedRollNo <= 0 ||
      !validText(department)
    ) {
      return res.status(400).json({
        message:
          "Enter valid student details and a password of at least 8 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingStudent = await Student.findOne({
      $or: [
        { email: normalizedEmail },
        { rollNo: normalizedRollNo },
      ],
    });

    if (existingStudent) {
      return res.status(400).json({
        message: "Email or Roll No already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await Student.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      rollNo: normalizedRollNo,
      department: department.trim(),
    });

    res.status(201).json({
      message: "Student registered successfully",
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "Email or Roll No already exists",
      });
    }

    console.error("Student registration failed:", error.name);

    res.status(500).json({
      message: "Server error",
    });
  }
});

// ================= TEACHER REGISTER =================

router.post("/register/teacher", async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      employeeId,
      subject,
    } = req.body || {};

    if (
      !validText(name) ||
      !validEmail(email) ||
      !validPassword(password) ||
      !validText(employeeId) ||
      !validText(subject)
    ) {
      return res.status(400).json({
        message:
          "Enter valid teacher details and a password of at least 8 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingTeacher = await Teacher.findOne({
      $or: [
        { email: normalizedEmail },
        { employeeId: employeeId.trim() },
      ],
    });

    if (existingTeacher) {
      return res.status(400).json({
        message: "Email or Employee ID already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await Teacher.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      employeeId: employeeId.trim(),
      subject: subject.trim(),
    });

    res.status(201).json({
      message: "Teacher registered successfully",
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "Email or Employee ID already exists",
      });
    }

    console.error("Teacher registration failed:", error.name);

    res.status(500).json({
      message: "Server error",
    });
  }
});

// ================= LOGIN =================

router.post("/login", async (req, res) => {
  try {
    const { email, password, role } = req.body || {};

    if (
      !validEmail(email) ||
      typeof password !== "string" ||
      !password.length ||
      Buffer.byteLength(password, "utf8") > 72 ||
      !["student", "teacher"].includes(role)
    ) {
      return res.status(400).json({
        message: "Invalid login details",
      });
    }

    const Model = role === "student" ? Student : Teacher;

    let user = await Model.findOne({
      email: email.trim().toLowerCase(),
    });

    // Compatibility with older student accounts
    if (!user && role === "student") {
      user = await Student.findOne({
        email: email.trim(),
      });
    }

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        id: user._id.toString(),
        name: user.name,
        role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
        algorithm: "HS256",
      }
    );

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role,
      },
    });

  } catch (error) {
    console.error("Login failed:", error.name);

    res.status(500).json({
      message: "Server error",
    });
  }
});

module.exports = router;
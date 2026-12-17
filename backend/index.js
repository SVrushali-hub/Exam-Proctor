const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const aiRoutes = require("./routes/aiRoutes");

const app = express();

// ==========================
// Health Check
// ==========================

app.get("/", (req, res) => {
  res.status(200).json({
    status: "Backend server is running",
  });
});

// ==========================
// Middleware
// ==========================

const allowedOrigins = (
  process.env.ALLOWED_ORIGINS ||
  "http://localhost:5173,http://localhost:4173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.disable("x-powered-by");

app.use(express.json({ limit: "5mb" }));

app.use(
  express.urlencoded({
    limit: "5mb",
    extended: true,
  })
);

// ==========================
// Database
// ==========================

// connectDB();

// ==========================
// Routes
// ==========================

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/student", require("./routes/studentRoutes"));
app.use("/api/teacher", require("./routes/teacherRoutes"));
app.use("/api/profile", require("./routes/profileRoutes"));
app.use("/api/exams", require("./routes/examRoutes"));
app.use("/api/proctor", require("./routes/proctorRoutes"));
app.use("/api/classrooms", require("./routes/classRoutes"));
app.use("/api/stream", require("./routes/streamRoutes"));
app.use("/api/ai", aiRoutes);
app.use("/api/violations", require("./routes/violationRoutes"));

// Static uploads

app.use("/uploads", express.static("uploads"));

// ==========================
// Start Server
// ==========================

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    if (!process.env.JWT_SECRET || !process.env.MONGO_URI) {
      throw new Error("Required environment variables are missing");
    }

    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();

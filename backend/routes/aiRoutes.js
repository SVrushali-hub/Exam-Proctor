const express = require("express");
const router = express.Router();

const {
  generatePaper
} = require("../controllers/aiController");

const {
  protect
} = require("../middleware/authMiddleware");

router.post("/generate", protect, generatePaper);

module.exports = router;
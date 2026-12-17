const express = require("express");
const router = express.Router();

const upload = require("../middleware/documentUpload");
const { protect } = require("../middleware/authMiddleware");
const {
  requireClassAccess,
} = require("../middleware/classAccess");

const streamController = require("../controllers/streamController");

// CREATE POST
router.post(
  "/",
  protect,

  (req, res, next) => {
    if (req.user.role !== "teacher") {
      return res.status(403).json({
        message: "Only teachers can create posts",
      });
    }

    next();
  },

  (req, res, next) => {
    upload.array("files", 5)(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          message: err.message,
        });
      }

      next();
    });
  },

  requireClassAccess((req) => req.body?.classCode),

  streamController.createPost
);

// GET POSTS
router.get(
  "/:classCode",
  protect,
  requireClassAccess((req) => req.params.classCode),
  streamController.getPosts
);

// ADD COMMENT
router.post(
  "/comment/:postId",
  protect,
  streamController.addComment
);

module.exports = router;
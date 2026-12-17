const StreamPost = require("../models/StreamPost");
const cloudinary = require("../config/cloudinary");
const path = require("path");

const {
  isValidId,
  hasClassAccess,
} = require("../middleware/classAccess");

// UPLOAD ATTACHMENT TO CLOUDINARY
const uploadAttachment = (file) => {
  return new Promise((resolve, reject) => {

    const isImage = file.mimetype.startsWith("image/");

    const extension = path.extname(file.originalname);

    const filename = path
      .basename(file.originalname, extension)
      .replace(/[^a-zA-Z0-9_-]/g, "_");

    const publicId = `${Date.now()}-${filename}`;

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "exam-proctor/stream-attachments",
        resource_type: isImage ? "image" : "raw",
        public_id: isImage
          ? publicId
          : `${publicId}${extension}`,
        unique_filename: true,
        overwrite: false
      },

      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result.secure_url);
        }
      }
    );

    stream.end(file.buffer);
  });
};

// CREATE POST
exports.createPost = async (req, res) => {
  try {

    if (!req.user) {
      return res.status(401).json({
        message: "User not authenticated"
      });
    }

    if (req.user.role !== "teacher") {
      return res.status(403).json({
        message: "Only teachers can create posts"
      });
    }

    const {
  classCode,
  title = "",
  content = "",
} = req.body || {};

if (
  typeof title !== "string" ||
  typeof content !== "string"
) {
  return res.status(400).json({
    message: "Invalid announcement content",
  });
}

if (
  !title.trim() &&
  !content.trim() &&
  !req.files?.length
) {
  return res.status(400).json({
    message: "Announcement cannot be empty",
  });
}

if (title.length > 200 || content.length > 10000) {
  return res.status(400).json({
    message: "Announcement exceeds the allowed length",
  });
}

const files = [];
    for (const file of req.files || []) {
      const fileUrl = await uploadAttachment(file);
      files.push(fileUrl);
    }

    const post = await StreamPost.create({
      classCode,
title: title.trim(),
content: content.trim(),
      files,
      authorId: req.user.id,
      authorName: req.user.name,
      authorRole: req.user.role
    });

    res.status(201).json(post);

  } catch (err) {

    console.error("CREATE POST ERROR:", err);

    res.status(500).json({
      message: "Failed to publish announcement or upload attachments"
    });

  }
};

// GET POSTS
exports.getPosts = async (req, res) => {
  try {

    const posts = await StreamPost.find({
      classCode: req.params.classCode
    }).sort({ createdAt: -1 });

    res.json(posts);

  } catch (err) {

    console.error("GET POSTS ERROR:", err);

    res.status(500).json({
      message: "Failed to fetch announcements"
    });

  }
};

// ADD COMMENT
exports.addComment = async (req, res) => {
  try {

    if (!req.user) {
      return res.status(401).json({
        message: "User not authenticated"
      });
    }

    if (!isValidId(req.params.postId)) {
  return res.status(400).json({
    message: "Invalid post ID",
  });
}

const { text } = req.body || {};

    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        message: "Comment cannot be empty"
      });
    }
if (text.length > 2000) {
  return res.status(400).json({
    message: "Comment exceeds the allowed length",
  });
}
    const post = await StreamPost.findById(
      req.params.postId
    );

    if (!post) {
      return res.status(404).json({
        message: "Post not found"
      });
    }
if (!(await hasClassAccess(post.classCode, req.user))) {
  return res.status(403).json({
    message: "Classroom access denied",
  });
}
    post.comments.push({
      userId: req.user.id,
      userName: req.user.name,
      userRole: req.user.role,
      text: text.trim()
    });

    await post.save();

    res.json(post);

  } catch (err) {

    console.error("COMMENT ERROR:", err);

    res.status(500).json({
      message: "Failed to add comment"
    });

  }
};
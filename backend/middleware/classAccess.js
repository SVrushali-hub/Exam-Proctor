const Class = require("../models/Class");

const isValidId = (id) =>
  typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);

const hasClassAccess = async (classCode, user) => {
  if (
    typeof classCode !== "string" ||
    !classCode.trim() ||
    !user ||
    !isValidId(user.id)
  ) {
    return false;
  }

  const query = { code: classCode };

  if (user.role === "teacher") {
    query.teacher = user.id;
  } else if (user.role === "student") {
    query.students = user.id;
  } else {
    return false;
  }

  return Boolean(await Class.exists(query));
};

const requireClassAccess = (getClassCode) => {
  return async (req, res, next) => {
    try {
      const classCode = getClassCode(req);

      if (
        typeof classCode !== "string" ||
        !classCode.trim()
      ) {
        return res.status(400).json({
          message: "Invalid classroom code",
        });
      }

      if (!req.user) {
        return res.status(401).json({
          message: "Authentication required",
        });
      }

      if (!(await hasClassAccess(classCode, req.user))) {
        return res.status(403).json({
          message: "Classroom access denied",
        });
      }

      next();
    } catch (error) {
      console.error("CLASS ACCESS ERROR:", error);

      return res.status(500).json({
        message: "Unable to verify classroom access",
      });
    }
  };
};

module.exports = {
  isValidId,
  hasClassAccess,
  requireClassAccess,
};
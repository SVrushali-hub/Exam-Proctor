// const jwt = require("jsonwebtoken");

// const protect = (req, res, next) => {
//   const authHeader = req.headers.authorization;

//   if (!authHeader || !authHeader.startsWith("Bearer ")) {
//     return res.status(401).json({ message: "No token provided" });
//   }

//   const token = authHeader.split(" ")[1];
// // console.log("AUTH HEADER:", req.headers.authorization);
//   try {
//     const decoded = jwt.verify(token, process.env.JWT_SECRET);

//     // ✅ FORCE correct shape
//     req.user = {
//       id: decoded.id || decoded._id,
//       name: decoded.name,
//       role: decoded.role,
//     };

//     next();
//   } catch (error) {
//     return res.status(401).json({ message: "Invalid token" });
//   }
// };

// module.exports = { protect };
const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (
    typeof authHeader !== "string" ||
    !/^Bearer \S+$/.test(authHeader)
  ) {
    return res.status(401).json({
      message: "No valid token provided",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );

    const id = decoded.id || decoded._id;

    if (
      typeof id !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(id) ||
      !["student", "teacher"].includes(decoded.role) ||
      typeof decoded.name !== "string"
    ) {
      return res.status(401).json({
        message: "Invalid token",
      });
    }

    req.user = {
      id,
      name: decoded.name,
      role: decoded.role,
    };

    next();

  } catch {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

module.exports = { protect };
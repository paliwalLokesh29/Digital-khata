const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
  try {
    // Header example:
    // Authorization: Bearer eyJhbGciOi...

    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const parts = authHeader.split(" ");

    if (
      parts.length !== 2 ||
      parts[0] !== "Bearer" ||
      !parts[1]
    ) {
      return res.status(401).json({
        message: "Invalid authentication token.",
      });
    }

    const token = parts[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (!decoded.shopkeeperId) {
      return res.status(401).json({
        message: "Invalid authentication token.",
      });
    }

    // Ab har protected API mein:
    // req.shopkeeperId available hoga.

    req.shopkeeperId =
      decoded.shopkeeperId;

    next();
  } catch (error) {
    console.log(
      "Authentication Error:",
      error.message
    );

    return res.status(401).json({
      message:
        "Session expired or invalid. Please login again.",
    });
  }
};

module.exports = authMiddleware;
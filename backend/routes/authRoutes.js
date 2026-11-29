const express = require("express");
const router = express.Router();

const {
  register,
  verifyEmail,
  login,
  getMe,
  googleLogin,
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");

router.post("/register", register);
router.post("/verify-email", verifyEmail);
router.post("/login", login);
router.get("/me", authMiddleware, getMe);

// Google Login
router.post("/google", googleLogin);

module.exports = router;
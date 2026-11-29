
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const sendEmail = require("../utils/sendEmail");
const { OAuth2Client } = require("google-auth-library");

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);

// CREATE JWT TOKEN
const createToken = (user) => {
  return jwt.sign(
    {
      userId: user._id,
      email: user.email,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

// REGISTER
exports.register = async (req, res) => {
  try {
    const { fullName, email, password } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: existingUser.isVerified
          ? "Email already registered. Please login."
          : "Account already exists but is not verified. Please request a new verification email.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const verificationToken = crypto
      .randomBytes(32)
      .toString("hex");

    const hashedVerificationToken = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      verificationToken: hashedVerificationToken,
      verificationTokenExpiry: Date.now() + 15 * 60 * 1000,
    });

    const verificationLink =
      `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;

    try {
      await sendEmail({
        to: user.email,
        subject: "Verify your StudySync account",
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:25px">
            <h2>Welcome to StudySync, ${user.fullName}!</h2>
            <p>Please verify your email address to activate your account.</p>
            <a href="${verificationLink}"
               style="display:inline-block;padding:12px 22px;background:#6c63ff;color:white;text-decoration:none;border-radius:6px">
              Verify Email
            </a>
            <p>This link expires in 15 minutes.</p>
            <p>If you did not create this account, you can ignore this email.</p>
          </div>
        `,
      });
    } catch (emailError) {
      await User.findByIdAndDelete(user._id);

      throw new Error(
        "Verification email could not be sent. Check email configuration."
      );
    }

    return res.status(201).json({
      message:
        "Registration successful. Please check your email to verify your account.",
    });
  } catch (error) {
    console.error("Register error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email already registered. Please login.",
      });
    }

    return res.status(500).json({
      message: error.message || "Registration failed",
    });
  }
};

// VERIFY EMAIL
exports.verifyEmail = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        message: "Verification token is required",
      });
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const user = await User.findOne({
      verificationToken: hashedToken,
      verificationTokenExpiry: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        message: "Verification link is invalid or expired",
      });
    }

    user.isVerified = true;
    user.verificationToken = null;
    user.verificationTokenExpiry = null;

    await user.save();

    const authToken = createToken(user);

    return res.json({
      message: "Email verified successfully",
      token: authToken,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Email verification error:", error.message);

    return res.status(500).json({
      message: "Email verification failed",
    });
  }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        message: "Please verify your email before logging in",
      });
    }

    const token = createToken(user);

    return res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      message: "Login failed",
    });
  }
};

// GET LOGGED-IN USER
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select(
      "-password -verificationToken -verificationTokenExpiry"
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.json({ user });
  } catch (error) {
    console.error("GetMe error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch user",
    });
  }
};

// GOOGLE LOGIN
exports.googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        message: "Google credential is required",
      });
    }

    // Verify Google ID token
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (
      !payload ||
      !payload.sub ||
      !payload.email ||
      payload.email_verified !== true
    ) {
      return res.status(401).json({
        message: "Google email is not verified",
      });
    }

    const email = payload.email.trim().toLowerCase();

    // Find existing account
    let user = await User.findOne({ email });

    if (user) {
      // Do not automatically link existing password accounts
      if (!user.googleId) {
        return res.status(409).json({
          message:
            "An account already exists with this email. Please login using your email and password. Google Sign-In is not linked to this account.",
        });
      }

      // Ensure the same Google account is used
      if (user.googleId !== payload.sub) {
        return res.status(409).json({
          message:
            "This email is already linked to another Google account.",
        });
      }

      // Existing Google account: login allowed
    } else {
      // Create a new Google account
      const randomPassword = crypto.randomBytes(32).toString("hex");

      const hashedPassword = await bcrypt.hash(
        randomPassword,
        12
      );

      user = await User.create({
        fullName: payload.name || "StudySync User",
        email,
        password: hashedPassword,
        isVerified: true,
        googleId: payload.sub,
      });
    }

    const token = createToken(user);

    return res.json({
      message: "Google login successful",
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Google Login Error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "An account already exists with this email. Please login using your existing account.",
      });
    }

    return res.status(500).json({
      message: "Google login failed. Please try again.",
    });
  }
};

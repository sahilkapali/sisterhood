import express from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import User from "../models/User.js";
import { protect } from "../middleware/auth.js";
import { sendPasswordResetEmail } from "../utils/mailer.js";

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many registration attempts. Please try again later." },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many login attempts. Please try again in 15 minutes." },
});

const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many reset requests. Please try again in 15 minutes." },
});

const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many password reset attempts. Please try again in 15 minutes." },
});

function hashToken(rawToken) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function signToken(userId) {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    const error = new Error("JWT_SECRET is not configured");
    error.status = 500;
    throw error;
  }

  return jwt.sign(
    { sub: String(userId) },
    secret,
    { expiresIn: "7d", algorithm: "HS256" }
  );
}

function formatUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    shippingAddress: user.shippingAddress,
  };
}

router.post("/register", registerLimiter, async (req, res, next) => {
  try {
    const { name, email, password, phone = "" } = req.body || {};

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      password.length < 6
    ) {
      return res.status(400).json({
        message: "Name, valid email, and password (minimum 6 characters) are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    if (typeof phone !== "string") {
      return res.status(400).json({
        message: "Phone number must be a string.",
      });
    }

    const normalizedPhone = phone.trim();

    if (normalizedPhone) {
      const cleanedPhone = normalizedPhone.replace(/[\s()-]/g, "");
      const validPhone =
        /^(\+977)?9[6-8]\d{8}$/.test(cleanedPhone) ||
        /^0?1\d{6,7}$/.test(cleanedPhone);

      if (!validPhone) {
        return res.status(400).json({
          message: "Please enter a valid Nepal phone number.",
        });
      }
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email is already registered.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: "customer",
      shippingAddress: {
        phone: normalizedPhone,
      },
    });

    const token = signToken(user._id);

    return res.status(201).json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        message: "Email is already registered.",
      });
    }

    next(error);
  }
});

router.post("/login", loginLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+passwordHash");

    if (!user || !user.passwordHash) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    if (user.isActive === false || user.disabled === true) {
      return res.status(403).json({
        message: "Account is disabled.",
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const token = signToken(user._id);

    return res.json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
});

router.post("/forgot-password", forgotPasswordLimiter, async (req, res, next) => {
  try {
    const { email } = req.body || {};

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        message: "Email address is required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user || user.isActive === false || user.disabled === true) {
      return res.status(200).json({
        message: "If an account exists for that email, a reset link has been sent.",
      });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    user.resetPasswordTokenHash = hashToken(rawToken);
    user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");
    const resetUrl = `${clientUrl}/?resetToken=${rawToken}`;

    try {
      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl,
      });
    } catch (mailError) {
      console.error("Failed to send reset email:", mailError?.message || mailError);
    }

    if (process.env.NODE_ENV !== "production") {
      console.info(`[DEV] Password reset link for ${normalizedEmail}: ${resetUrl}`);
    }

    return res.status(200).json({
      message: "If an account exists for that email, a reset link has been sent.",
    });
  } catch (error) {
    next(error);
  }
});

router.post("/reset-password", resetPasswordLimiter, async (req, res, next) => {
  try {
    const { token, password } = req.body || {};

    if (
      typeof token !== "string" ||
      !token.trim() ||
      typeof password !== "string" ||
      password.length < 6
    ) {
      return res.status(400).json({
        message: "A valid token and password (minimum 6 characters) are required.",
      });
    }

    const tokenHash = hashToken(token.trim());
    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() },
    }).select("+resetPasswordTokenHash");

    if (!user) {
      return res.status(400).json({
        message: "This reset link is invalid or has expired.",
      });
    }

    if (user.isActive === false || user.disabled === true) {
      return res.status(403).json({
        message: "Account is disabled.",
      });
    }

    user.passwordHash = await bcrypt.hash(password, 12);
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpiresAt = null;
    await user.save();

    return res.status(200).json({
      message: "Password updated. You can now sign in.",
    });
  } catch (error) {
    next(error);
  }
});

router.get("/me", protect, async (req, res, next) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const freshUser = await User.findById(userId);

    if (!freshUser) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    if (freshUser.isActive === false || freshUser.disabled === true) {
      return res.status(403).json({
        message: "Account is disabled.",
      });
    }

    return res.json({
      success: true,
      user: formatUser(freshUser),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
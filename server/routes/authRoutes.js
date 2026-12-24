import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

router.post("/register", async (req, res, next) => {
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

    // Explicitly lock role to "customer" so callers cannot self-promote via body.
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

router.post("/login", async (req, res, next) => {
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
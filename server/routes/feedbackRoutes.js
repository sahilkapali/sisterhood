import express from "express";
import { rateLimit } from "express-rate-limit";
import { sendFeedbackEmail } from "../utils/mailer.js";

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const feedbackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many feedback submissions. Please try again in 15 minutes.",
  },
});

router.post("/", feedbackLimiter, async (req, res) => {
  try {
    const { name = "", email = "", rating = 5, message = "" } = req.body || {};

    if (typeof message !== "string" || message.trim().length < 5) {
      return res.status(400).json({
        message: "Please write at least 5 characters of feedback.",
      });
    }

    if (message.trim().length > 2000) {
      return res.status(400).json({
        message: "Feedback message is too long (max 2000 characters).",
      });
    }

    const cleanEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";
    if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address or leave it blank.",
      });
    }

    const numericRating = Number(rating);
    const cleanRating = Number.isFinite(numericRating)
      ? Math.min(5, Math.max(1, Math.round(numericRating)))
      : 5;

    const mailResult = await sendFeedbackEmail({
      name: typeof name === "string" ? name.trim().slice(0, 100) : "Anonymous",
      email: cleanEmail,
      rating: cleanRating,
      message: message.trim(),
    });

    if (!mailResult?.delivered) {
      console.warn(
        "Feedback email was not delivered:",
        mailResult?.reason || "unknown_reason"
      );
      return res.status(503).json({
        success: false,
        message:
          "Email service is not configured on the server. Please try again later.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Thank you! Your feedback has been sent.",
    });
  } catch (error) {
    console.error("Failed to send feedback email:", error?.message || error);
    return res.status(500).json({
      message: "Could not send feedback right now. Please try again later.",
    });
  }
});

export default router;
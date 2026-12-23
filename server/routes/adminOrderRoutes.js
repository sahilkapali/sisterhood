import express from "express";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { protect } from "../middleware/auth.js";
import { adminOnly } from "../middleware/adminOnly.js";

const router = express.Router();

const ALLOWED_STATUSES = new Set([
  "placed",
  "confirmed",
  "dispatched",
  "delivered",
  "cancelled",
]);

const ALLOWED_TRANSITIONS = {
  placed: new Set(["confirmed", "cancelled"]),
  confirmed: new Set(["dispatched", "cancelled"]),
  dispatched: new Set(["delivered", "cancelled"]),
  delivered: new Set([]),
  cancelled: new Set([]),
};

router.use(protect, adminOnly);

// GET /api/admin/orders?status=placed&limit=50
router.get("/orders", async (req, res, next) => {
  try {
    const filter = {};
    const status = typeof req.query.status === "string" ? req.query.status.trim() : "";

    if (status && ALLOWED_STATUSES.has(status)) {
      filter.status = status;
    }

    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 200);

    const orders = await Order.find(filter)
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(limit);

    return res.status(200).json({ success: true, orders });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/orders/:id/status
router.patch("/orders/:id/status", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID." });
    }

    const nextStatus = typeof req.body?.status === "string" ? req.body.status.trim() : "";
    if (!ALLOWED_STATUSES.has(nextStatus)) {
      return res.status(400).json({ success: false, message: "Invalid order status." });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const allowedNext = ALLOWED_TRANSITIONS[order.status] || new Set();
    if (order.status !== nextStatus && !allowedNext.has(nextStatus)) {
      return res.status(409).json({
        success: false,
        message: `Cannot transition order from ${order.status} to ${nextStatus}.`,
      });
    }

    // Restore stock once when cancelling an active order
    if (nextStatus === "cancelled" && order.status !== "cancelled") {
      for (const item of order.items || []) {
        if (item.colorName) {
          await Product.updateOne(
            { _id: item.product, "variants.colorName": item.colorName },
            { $inc: { "variants.$.stock": item.quantity } }
          );
        }
      }
    }

    order.status = nextStatus;

    if (
      nextStatus === "delivered" &&
      order.paymentMethod === "cod" &&
      order.paymentStatus === "pending"
    ) {
      order.paymentStatus = "paid";
    }

    if (
      req.body?.paymentStatus &&
      ["pending", "paid", "failed"].includes(req.body.paymentStatus)
    ) {
      order.paymentStatus = req.body.paymentStatus;
    }

    await order.save();

    return res.status(200).json({ success: true, order });
  } catch (err) {
    next(err);
  }
});

export default router;
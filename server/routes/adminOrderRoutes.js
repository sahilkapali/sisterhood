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

const ALLOWED_PAYMENT_STATUSES = new Set(["pending", "paid", "failed"]);

const ALLOWED_TRANSITIONS = {
  placed: new Set(["confirmed", "cancelled"]),
  confirmed: new Set(["dispatched", "cancelled"]),
  dispatched: new Set(["delivered", "cancelled"]),
  delivered: new Set([]),
  cancelled: new Set([]),
};

router.use(protect, adminOnly);

async function syncProductStockFlag(productId, session) {
  const doc = await Product.findById(productId).session(session).lean();
  if (!doc) return;
  const totalVariantStock = Array.isArray(doc.variants)
    ? doc.variants.reduce((sum, v) => sum + Number(v?.stock || 0), 0)
    : 0;
  await Product.updateOne(
    { _id: productId },
    { $set: { inStock: totalVariantStock > 0 } },
    { session }
  );
}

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
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID." });
    }

    const nextStatus = typeof req.body?.status === "string" ? req.body.status.trim() : "";
    if (!ALLOWED_STATUSES.has(nextStatus)) {
      return res.status(400).json({ success: false, message: "Invalid order status." });
    }

    const requestedPaymentStatus =
      typeof req.body?.paymentStatus === "string" ? req.body.paymentStatus.trim() : "";
    if (requestedPaymentStatus && !ALLOWED_PAYMENT_STATUSES.has(requestedPaymentStatus)) {
      return res.status(400).json({ success: false, message: "Invalid payment status." });
    }

    let resultOrder = null;

    await session.withTransaction(async () => {
      const order = await Order.findById(id).session(session);
      if (!order) {
        const err = new Error("Order not found.");
        err.statusCode = 404;
        throw err;
      }

      const allowedNext = ALLOWED_TRANSITIONS[order.status] || new Set();
      if (order.status !== nextStatus && !allowedNext.has(nextStatus)) {
        const err = new Error(
          `Cannot transition order from ${order.status} to ${nextStatus}.`
        );
        err.statusCode = 409;
        throw err;
      }

      // Atomically claim restock rights once when cancelling an active order
      if (nextStatus === "cancelled" && order.status !== "cancelled") {
        const claimed = await Order.findOneAndUpdate(
          {
            _id: order._id,
            status: { $ne: "cancelled" },
            restockedAt: null,
          },
          {
            $set: {
              status: "cancelled",
              restockedAt: new Date(),
            },
          },
          { new: true, session }
        );

        if (!claimed) {
          const err = new Error("Order was already cancelled or restocked.");
          err.statusCode = 409;
          throw err;
        }

        const touchedProductIds = new Set();
        for (const item of claimed.items || []) {
          if (item.product && item.colorName) {
            await Product.updateOne(
              { _id: item.product, "variants.colorName": item.colorName },
              { $inc: { "variants.$.stock": item.quantity } },
              { session }
            );
            touchedProductIds.add(String(item.product));
          }
        }

        for (const productId of touchedProductIds) {
          await syncProductStockFlag(productId, session);
        }

        if (requestedPaymentStatus) {
          claimed.paymentStatus = requestedPaymentStatus;
          await claimed.save({ session });
        }

        resultOrder = claimed;
        return;
      }

      order.status = nextStatus;

      if (
        nextStatus === "delivered" &&
        order.paymentMethod === "cod" &&
        order.paymentStatus === "pending"
      ) {
        order.paymentStatus = "paid";
      }

      if (requestedPaymentStatus) {
        order.paymentStatus = requestedPaymentStatus;
      }

      await order.save({ session });
      resultOrder = order;
    });

    return res.status(200).json({ success: true, order: resultOrder });
  } catch (err) {
    if (err?.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    next(err);
  } finally {
    await session.endSession();
  }
});

export default router;
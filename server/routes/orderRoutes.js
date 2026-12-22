import express from "express";
import crypto from "crypto";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

const ALLOWED_PAYMENT_METHODS = new Set([
  "cod",
  "esewa_sandbox",
  "khalti_sandbox",
]);

function computeShippingNpr(zone, subtotalNpr) {
  if (zone === "outside_valley") {
    return subtotalNpr >= 25000 ? 0 : 350;
  }
  return subtotalNpr >= 15000 ? 0 : 150;
}

router.post("/", protect, async (req, res, next) => {
  try {
    const {
      items = [],
      deliveryZone = "kathmandu_valley",
      paymentMethod = "cod",
      shippingAddress = {},
    } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json({ message: "Order must include at least one item" });
    }

    if (!ALLOWED_PAYMENT_METHODS.has(paymentMethod)) {
      return res
        .status(400)
        .json({ message: "Unsupported payment method" });
    }

    const { fullName, phone, city, addressLine } = shippingAddress || {};
    if (
      !fullName?.trim() ||
      !phone?.trim() ||
      !city?.trim() ||
      !addressLine?.trim()
    ) {
      return res
        .status(400)
        .json({ message: "Complete shipping address is required" });
    }

    const resolvedItems = [];
    let subtotalNpr = 0;

    for (const raw of items) {
      const qty = Math.max(1, Math.floor(Number(raw?.quantity) || 1));
      const rawIdentifier = raw?.productId ?? raw?.slug ?? raw?.id;
      const idOrSlug =
        typeof rawIdentifier === "string" ? rawIdentifier.trim() : "";

      if (!idOrSlug) {
        return res
          .status(400)
          .json({ message: "Each order item must include a product slug or ID" });
      }

      const query = mongoose.Types.ObjectId.isValid(idOrSlug)
        ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug }] }
        : { slug: idOrSlug };

      const product = await Product.findOne(query);
      if (!product) {
        return res
          .status(400)
          .json({ message: `Unknown product: ${idOrSlug}` });
      }

      const unitPriceNpr = product.priceNpr;
      subtotalNpr += unitPriceNpr * qty;

      resolvedItems.push({
        product: product._id,
        slug: product.slug,
        title: product.title,
        colorName: typeof raw?.colorName === "string" ? raw.colorName.trim() : "",
        size: typeof raw?.size === "string" && raw.size.trim() ? raw.size.trim() : "M",
        quantity: qty,
        unitPriceNpr,
      });
    }

    const zone =
      deliveryZone === "outside_valley" ? "outside_valley" : "kathmandu_valley";
    const shippingFeeNpr = computeShippingNpr(zone, subtotalNpr);
    const totalNpr = subtotalNpr + shippingFeeNpr;

    const orderNumber = `SH-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const order = await Order.create({
      orderNumber,
      user: req.user._id,
      items: resolvedItems,
      deliveryZone: zone,
      subtotalNpr,
      shippingFeeNpr,
      totalNpr,
      paymentMethod,
      paymentStatus: "pending",
      status: "placed",
      shippingAddress: {
        fullName: fullName.trim(),
        phone: phone.trim(),
        city: city.trim(),
        addressLine: addressLine.trim(),
      },
    });

    return res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

router.get("/my-orders", protect, async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({
      createdAt: -1,
    });
    return res.json({ orders });
  } catch (err) {
    next(err);
  }
});

export default router;
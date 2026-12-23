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

const KATHMANDU_VALLEY_DISTRICTS = new Set([
  "kathmandu",
  "lalitpur",
  "patan",
  "bhaktapur",
  "kirtipur",
  "madhyapur thimi",
]);

function resolveDeliveryZone(requestedZone, district = "", city = "") {
  const normalizedDistrict = String(district).trim().toLowerCase();
  const normalizedCity = String(city).trim().toLowerCase();

  if (normalizedDistrict) {
    return KATHMANDU_VALLEY_DISTRICTS.has(normalizedDistrict)
      ? "kathmandu_valley"
      : "outside_valley";
  }

  if (KATHMANDU_VALLEY_DISTRICTS.has(normalizedCity)) {
    return "kathmandu_valley";
  }

  return requestedZone === "outside_valley"
    ? "outside_valley"
    : "kathmandu_valley";
}

function computeShippingNpr(zone, subtotalNpr) {
  if (zone === "outside_valley") {
    return subtotalNpr >= 25000 ? 0 : 350;
  }
  return subtotalNpr >= 15000 ? 0 : 150;
}

async function restoreReservedStock(reserved) {
  for (const r of reserved) {
    try {
      await Product.updateOne(
        { _id: r.productId, "variants.colorName": r.colorName },
        { $inc: { "variants.$.stock": r.qty } }
      );
    } catch {
      // Best-effort rollback for already-decremented items
    }
  }
}

router.post("/", protect, async (req, res, next) => {
  const reserved = [];

  try {
    const {
      items = [],
      deliveryZone,
      paymentMethod = "cod",
      shippingAddress = {},
      idempotencyKey,
    } = req.body || {};

    const cleanIdempotencyKey =
      typeof idempotencyKey === "string" && idempotencyKey.trim()
        ? idempotencyKey.trim()
        : undefined;

    if (cleanIdempotencyKey) {
      const existing = await Order.findOne({
        idempotencyKey: cleanIdempotencyKey,
        user: req.user._id,
      });
      if (existing) {
        return res.status(200).json({ order: existing, deduplicated: true });
      }
    }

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

    const {
      fullName,
      phone,
      district = "",
      city,
      addressLine,
    } = shippingAddress || {};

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
      const rawQty = Number(raw?.quantity);
      if (!Number.isInteger(rawQty) || rawQty < 1) {
        await restoreReservedStock(reserved);
        return res
          .status(400)
          .json({ message: "Item quantity must be a positive integer" });
      }
      const qty = rawQty;

      const rawIdentifier = raw?.productId ?? raw?.slug ?? raw?.id;
      const idOrSlug =
        typeof rawIdentifier === "string" ? rawIdentifier.trim() : "";

      if (!idOrSlug) {
        await restoreReservedStock(reserved);
        return res
          .status(400)
          .json({ message: "Each order item must include a product slug or ID" });
      }

      const query = mongoose.Types.ObjectId.isValid(idOrSlug)
        ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug }] }
        : { slug: idOrSlug };

      const product = await Product.findOne(query);
      if (!product) {
        await restoreReservedStock(reserved);
        return res
          .status(400)
          .json({ message: `Unknown product: ${idOrSlug}` });
      }

      const requestedColor =
        typeof raw?.colorName === "string" ? raw.colorName.trim() : "";
      const matchedVariant =
        product.variants.find((v) => v.colorName === requestedColor) ||
        product.variants[0];

      if (matchedVariant) {
        const updated = await Product.findOneAndUpdate(
          {
            _id: product._id,
            variants: {
              $elemMatch: {
                colorName: matchedVariant.colorName,
                stock: { $gte: qty },
              },
            },
          },
          {
            $inc: { "variants.$.stock": -qty },
          },
          { new: true }
        );

        if (!updated) {
          await restoreReservedStock(reserved);
          return res.status(409).json({
            message: `Insufficient stock for ${product.title} (${matchedVariant.colorName})`,
          });
        }

        reserved.push({
          productId: product._id,
          colorName: matchedVariant.colorName,
          qty,
        });
      }

      const unitPriceNpr = product.priceNpr;
      subtotalNpr += unitPriceNpr * qty;

      resolvedItems.push({
        product: product._id,
        slug: product.slug,
        title: product.title,
        colorName: matchedVariant ? matchedVariant.colorName : requestedColor,
        size:
          typeof raw?.size === "string" && raw.size.trim()
            ? raw.size.trim()
            : "M",
        quantity: qty,
        unitPriceNpr,
      });
    }

    const zone = resolveDeliveryZone(deliveryZone, district, city);
    const shippingFeeNpr = computeShippingNpr(zone, subtotalNpr);
    const totalNpr = subtotalNpr + shippingFeeNpr;

    const orderNumber = `SH-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const orderData = {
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
        district: String(district || "").trim(),
        city: city.trim(),
        addressLine: addressLine.trim(),
      },
    };

    if (cleanIdempotencyKey) {
      orderData.idempotencyKey = cleanIdempotencyKey;
    }

    const order = await Order.create(orderData);

    return res.status(201).json({ order });
  } catch (err) {
    if (reserved.length > 0) {
      await restoreReservedStock(reserved);
    }
    if (err?.code === 11000 && err?.keyPattern?.idempotencyKey) {
      const existing = await Order.findOne({
        idempotencyKey: req.body?.idempotencyKey,
        user: req.user._id,
      });
      if (existing) {
        return res.status(200).json({ order: existing, deduplicated: true });
      }
    }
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
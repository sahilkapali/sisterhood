import express from "express";
import crypto from "crypto";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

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

router.post("/", protect, async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    const {
      items = [],
      deliveryZone,
      paymentMethod = "cod",
      shippingAddress = {},
      idempotencyKey,
    } = req.body || {};

    if (paymentMethod !== "cod") {
      return res.status(400).json({
        message: "Only Cash on Delivery (cod) is currently supported. eSewa and Khalti are coming soon.",
      });
    }

    const cleanIdempotencyKey =
      typeof idempotencyKey === "string" && idempotencyKey.trim()
        ? idempotencyKey.trim()
        : undefined;

    if (!Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json({ message: "Order must include at least one item" });
    }

    const {
      fullName,
      phone,
      district = "",
      city,
      addressLine,
    } = shippingAddress || {};

    if (
      typeof fullName !== "string" ||
      typeof phone !== "string" ||
      typeof city !== "string" ||
      typeof addressLine !== "string" ||
      !fullName.trim() ||
      !phone.trim() ||
      !city.trim() ||
      !addressLine.trim()
    ) {
      return res
        .status(400)
        .json({ message: "Complete shipping address is required" });
    }

    let resultOrder = null;
    let deduplicated = false;

    await session.withTransaction(async () => {
      if (cleanIdempotencyKey) {
        const existing = await Order.findOne({
          idempotencyKey: cleanIdempotencyKey,
          user: req.user._id,
        }).session(session);
        if (existing) {
          resultOrder = existing;
          deduplicated = true;
          return;
        }
      }

      const resolvedItems = [];
      const touchedProductIds = new Set();
      let subtotalNpr = 0;

      for (const raw of items) {
        const rawQty = Number(raw?.quantity);
        if (!Number.isInteger(rawQty) || rawQty < 1) {
          const err = new Error("Item quantity must be a positive integer");
          err.statusCode = 400;
          throw err;
        }
        const qty = rawQty;

        const rawIdentifier = raw?.productId ?? raw?.slug ?? raw?.id;
        const idOrSlug =
          typeof rawIdentifier === "string" ? rawIdentifier.trim().toLowerCase() : "";

        if (!idOrSlug) {
          const err = new Error("Each order item must include a product slug or ID");
          err.statusCode = 400;
          throw err;
        }

        const query = mongoose.Types.ObjectId.isValid(idOrSlug)
          ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug }] }
          : { slug: idOrSlug };

        const product = await Product.findOne(query).session(session);
        if (!product || product.isActive === false || product.archived === true) {
          const err = new Error(`Product unavailable or archived: ${idOrSlug}`);
          err.statusCode = 400;
          throw err;
        }

        const requestedColor =
          typeof raw?.colorName === "string" ? raw.colorName.trim() : "";
        const variants = Array.isArray(product.variants) ? product.variants : [];

        if (variants.length === 0) {
          const err = new Error(`No variants configured for ${product.title}`);
          err.statusCode = 409;
          throw err;
        }

        const matchedVariant = variants.find((v) => v.colorName === requestedColor);
        if (!matchedVariant) {
          const err = new Error(
            `Unknown or missing color variant "${requestedColor}" for ${product.title}`
          );
          err.statusCode = 400;
          throw err;
        }

        const updated = await Product.findOneAndUpdate(
          {
            _id: product._id,
            isActive: { $ne: false },
            archived: { $ne: true },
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
          { new: true, session }
        );

        if (!updated) {
          const err = new Error(
            `Insufficient stock for ${product.title} (${matchedVariant.colorName})`
          );
          err.statusCode = 409;
          throw err;
        }

        touchedProductIds.add(String(product._id));

        const unitPriceNpr = Number(product.priceNpr);
        subtotalNpr += unitPriceNpr * qty;

        const allowedSizes = Array.isArray(product.sizes) ? product.sizes : [];
        const requestedSize =
          typeof raw?.size === "string" ? raw.size.trim() : "";
        const resolvedSize =
          allowedSizes.length > 0
            ? allowedSizes.includes(requestedSize)
              ? requestedSize
              : allowedSizes[0]
            : requestedSize || "M";

        resolvedItems.push({
          product: product._id,
          slug: product.slug,
          title: product.title,
          colorName: matchedVariant.colorName,
          size: resolvedSize,
          quantity: qty,
          unitPriceNpr,
        });
      }

      for (const productId of touchedProductIds) {
        await syncProductStockFlag(productId, session);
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
        paymentMethod: "cod",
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

      const [created] = await Order.create([orderData], { session });
      resultOrder = created;
    });

    return res.status(deduplicated ? 200 : 201).json({
      order: resultOrder,
      deduplicated,
    });
  } catch (err) {
    if (err?.code === 11000 && err?.keyPattern?.idempotencyKey) {
      const existing = await Order.findOne({
        idempotencyKey: req.body?.idempotencyKey,
        user: req.user._id,
      });
      if (existing) {
        return res.status(200).json({ order: existing, deduplicated: true });
      }
    }
    if (err?.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    next(err);
  } finally {
    await session.endSession();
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
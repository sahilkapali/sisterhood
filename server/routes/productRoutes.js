import express from "express";
import mongoose from "mongoose";
import Product from "../models/Product.js";

const router = express.Router();

const CATEGORIES = new Set(["Women", "Men", "Accessories", "Footwear"]);

function buildActiveFilter(query) {
  const filter = {
    isActive: { $ne: false },
    archived: { $ne: true },
  };

  const rawCategory =
    typeof query.category === "string" ? query.category.trim() : "";
  if (rawCategory && rawCategory.toLowerCase() !== "all") {
    if (rawCategory.toLowerCase() === "signature") {
      filter.isBestSeller = true;
    } else if (CATEGORIES.has(rawCategory)) {
      filter.category = rawCategory;
    }
  }

  if (query.isBestSeller === "true" || query.signature === "true") {
    filter.isBestSeller = true;
  }

  if (query.isNewArrival === "true") {
    filter.isNewArrival = true;
  }

  if (query.inStock === "true") {
    filter.inStock = true;
  }

  const search = typeof query.q === "string" ? query.q.trim() : "";
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [
      { title: regex },
      { subtitle: regex },
      { slug: regex },
      { category: regex },
      { "variants.colorName": regex },
    ];
  }

  return filter;
}

// GET /api/products
router.get("/", async (req, res, next) => {
  try {
    const filter = buildActiveFilter(req.query || {});
    const products = await Product.find(filter).sort({ createdAt: -1 }).lean();
    return res.status(200).json({ success: true, products });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:idOrSlug
router.get("/:idOrSlug", async (req, res, next) => {
  try {
    const key = String(req.params.idOrSlug || "").trim();
    if (!key) {
      return res
        .status(400)
        .json({ success: false, message: "Product identifier is required." });
    }

    const baseFilter = {
      isActive: { $ne: false },
      archived: { $ne: true },
    };

    const lookup = mongoose.Types.ObjectId.isValid(key)
      ? { $or: [{ _id: key }, { slug: key.toLowerCase() }] }
      : { slug: key.toLowerCase() };

    const product = await Product.findOne({ ...baseFilter, ...lookup }).lean();
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });
    }

    return res.status(200).json({ success: true, product });
  } catch (err) {
    if (err?.name === "CastError") {
      return res
        .status(400)
        .json({ success: false, message: "Invalid product identifier." });
    }
    next(err);
  }
});

export default router;
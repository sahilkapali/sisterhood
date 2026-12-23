import express from "express";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import { protect } from "../middleware/auth.js";
import { adminOnly } from "../middleware/adminOnly.js";

const router = express.Router();

router.use(protect, adminOnly);

const ALLOWED_VARIANT_KEYS = [
  "sku",
  "size",
  "color",
  "colorName",
  "priceNpr",
  "stock",
  "image",
];

function sanitizeVariants(rawVariants, fallbackVariants = [], fallbackImage = "") {
  if (!Array.isArray(rawVariants) || rawVariants.length === 0) {
    return null;
  }

  return rawVariants.map((variant, idx) => {
    const existing = fallbackVariants[idx] || {};
    const clean = {};
    for (const key of ALLOWED_VARIANT_KEYS) {
      if (variant && variant[key] !== undefined) {
        clean[key] = variant[key];
      }
    }

    const priceNpr = Number(
      clean.priceNpr ?? existing.priceNpr ?? 0
    );
    const stock = Number(clean.stock ?? existing.stock ?? 0);

    if (!Number.isFinite(priceNpr) || priceNpr < 0) {
      throw new Error(`Invalid priceNpr on variant ${idx}`);
    }
    if (!Number.isInteger(stock) || stock < 0) {
      throw new Error(`Invalid stock on variant ${idx}`);
    }

    const colorName = String(
      clean.colorName ?? existing.colorName ?? clean.color ?? existing.color ?? "Default"
    ).trim();

    return {
      sku: String(clean.sku ?? existing.sku ?? `VAR-${idx + 1}`).trim(),
      size: String(clean.size ?? existing.size ?? "Standard").trim(),
      color: String(clean.color ?? existing.color ?? colorName).trim(),
      colorName,
      priceNpr,
      stock,
      image: String(
        clean.image ?? existing.image ?? fallbackImage ?? ""
      ).trim(),
    };
  });
}

// GET /api/admin/products
router.get("/products", async (req, res, next) => {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, products });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/products
router.post("/products", async (req, res, next) => {
  try {
    const payload = { ...req.body };
    if (payload.priceNpr !== undefined) {
      payload.priceNpr = Number(payload.priceNpr);
    }

    if (typeof payload.isActive === "boolean" && payload.archived === undefined) {
      payload.archived = !payload.isActive;
    } else if (typeof payload.archived === "boolean" && payload.isActive === undefined) {
      payload.isActive = !payload.archived;
    }

    if (Array.isArray(payload.variants) && payload.variants.length > 0) {
      payload.variants = sanitizeVariants(payload.variants, [], payload.images?.[0] || "");
      const totalStock = payload.variants.reduce((sum, v) => sum + v.stock, 0);
      if (payload.inStock === undefined) {
        payload.inStock = totalStock > 0;
      }
    }

    const product = await Product.create(payload);
    return res.status(201).json({ success: true, product });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A product with this slug already exists.",
      });
    }
    if (err?.name === "ValidationError") {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (err?.message?.startsWith("Invalid ")) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next(err);
  }
});

// PATCH /api/admin/products/:id
router.patch("/products/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid product ID." });
    }

    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    const allowedFields = [
      "title",
      "subtitle",
      "category",
      "priceNpr",
      "description",
      "composition",
      "images",
      "sizes",
      "variants",
      "isNewArrival",
      "isBestSeller",
      "inStock",
      "isActive",
      "archived",
    ];

    const updates = {};
    for (const key of allowedFields) {
      if (req.body?.[key] === undefined) continue;
      if (key === "variants") continue;
      updates[key] = key === "priceNpr" ? Number(req.body[key]) : req.body[key];
    }

    if (typeof updates.isActive === "boolean" && updates.archived === undefined) {
      updates.archived = !updates.isActive;
    } else if (typeof updates.archived === "boolean" && updates.isActive === undefined) {
      updates.isActive = !updates.archived;
    }

    if (req.body?.variants !== undefined) {
      const fallbackImage =
        (Array.isArray(updates.images) && updates.images[0]) ||
        (Array.isArray(existingProduct.images) && existingProduct.images[0]) ||
        "";
      const sanitized = sanitizeVariants(
        req.body.variants,
        existingProduct.variants || [],
        fallbackImage
      );
      if (!sanitized) {
        return res.status(400).json({
          success: false,
          message: "variants must be a non-empty array.",
        });
      }
      updates.variants = sanitized;
      const totalStock = sanitized.reduce((sum, v) => sum + v.stock, 0);
      if (updates.inStock === undefined) {
        updates.inStock = totalStock > 0;
      }
    }

    const product = await Product.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({ success: true, product });
  } catch (err) {
    if (err?.name === "ValidationError") {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (err?.message?.startsWith("Invalid ")) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next(err);
  }
});

// DELETE /api/admin/products/:id (soft-archive by default; ?hard=true for permanent purge)
router.delete("/products/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid product ID." });
    }

    const hardDelete = req.query?.hard === "true";
    if (hardDelete) {
      const deleted = await Product.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({ success: false, message: "Product not found." });
      }
      return res.status(200).json({
        success: true,
        deletedId: deleted._id,
        archived: true,
        hardDeleted: true,
      });
    }

    const archivedProduct = await Product.findByIdAndUpdate(
      id,
      { isActive: false, archived: true, inStock: false },
      { new: true, runValidators: true }
    );
    if (!archivedProduct) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    return res.status(200).json({
      success: true,
      deletedId: archivedProduct._id,
      archived: true,
      product: archivedProduct,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
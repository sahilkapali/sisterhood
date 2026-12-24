import express from "express";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import { protect } from "../middleware/auth.js";
import { adminOnly } from "../middleware/adminOnly.js";

const router = express.Router();

router.use(protect, adminOnly);

const CATEGORIES = new Set(["Women", "Men", "Accessories", "Footwear"]);
const PLACEHOLDER_IMAGE = "/images/placeholder-piece.jpg";
const ALLOWED_VARIANT_KEYS = ["colorName", "hex", "image", "stock"];

function slugifyTitle(input) {
  return String(input || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeHex(rawHex, fallback = "#d7ae68") {
  const value = typeof rawHex === "string" ? rawHex.trim() : "";
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)) {
    return value;
  }
  return fallback;
}

function sanitizeImages(rawImages, fallbackImage = PLACEHOLDER_IMAGE) {
  if (!Array.isArray(rawImages)) return [];
  const cleaned = rawImages
    .map((img) => (typeof img === "string" ? img.trim() : ""))
    .filter(Boolean);
  return cleaned.length > 0 ? cleaned : [fallbackImage];
}

function sanitizeSizes(rawSizes) {
  if (!Array.isArray(rawSizes)) return [];
  return rawSizes
    .map((s) => (typeof s === "string" ? s.trim() : ""))
    .filter(Boolean);
}

function sanitizeVariants(rawVariants, fallbackVariants = [], fallbackImage = PLACEHOLDER_IMAGE) {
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

    const colorName = String(
      clean.colorName ?? existing.colorName ?? ""
    ).trim();
    if (!colorName) {
      throw new Error(`Invalid colorName on variant ${idx}`);
    }

    const rawStock = clean.stock !== undefined ? Number(clean.stock) : Number(existing.stock ?? 0);
    if (!Number.isFinite(rawStock) || !Number.isInteger(rawStock) || rawStock < 0) {
      throw new Error(`Invalid stock on variant ${idx}`);
    }

    const hex = normalizeHex(clean.hex, normalizeHex(existing.hex, "#d7ae68"));
    const image = String(
      clean.image ?? existing.image ?? fallbackImage ?? PLACEHOLDER_IMAGE
    ).trim() || PLACEHOLDER_IMAGE;

    return {
      colorName,
      hex,
      image,
      stock: rawStock,
    };
  });
}

function normalizePriceNpr(rawPrice) {
  const value = Number(rawPrice);
  if (!Number.isFinite(value) || !Number.isInteger(value) || value < 100) {
    throw new Error("Invalid priceNpr: must be an integer >= 100");
  }
  return value;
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
    const body = req.body || {};
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title) {
      return res.status(400).json({ success: false, message: "title is required." });
    }

    const category = typeof body.category === "string" ? body.category.trim() : "";
    if (!CATEGORIES.has(category)) {
      return res.status(400).json({
        success: false,
        message: "category must be one of Women, Men, Accessories, Footwear.",
      });
    }

    const slug = slugifyTitle(body.slug || title);
    if (!slug) {
      return res.status(400).json({ success: false, message: "Valid slug or title is required." });
    }

    const priceNpr = normalizePriceNpr(body.priceNpr);
    const images = sanitizeImages(body.images, PLACEHOLDER_IMAGE);
    const primaryImage = images[0] || PLACEHOLDER_IMAGE;

    let isActive = typeof body.isActive === "boolean" ? body.isActive : true;
    let archived = typeof body.archived === "boolean" ? body.archived : !isActive;
    if (typeof body.isActive === "boolean" && body.archived === undefined) {
      archived = !body.isActive;
    } else if (typeof body.archived === "boolean" && body.isActive === undefined) {
      isActive = !body.archived;
    }

    let variants = [];
    if (Array.isArray(body.variants) && body.variants.length > 0) {
      variants = sanitizeVariants(body.variants, [], primaryImage);
    }

    const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
    const inStock =
      typeof body.inStock === "boolean"
        ? body.inStock
        : variants.length > 0
          ? totalStock > 0
          : true;

    const payload = {
      slug,
      title,
      subtitle: typeof body.subtitle === "string" ? body.subtitle.trim() : "",
      category,
      priceNpr,
      description: typeof body.description === "string" ? body.description.trim() : "",
      composition: typeof body.composition === "string" ? body.composition.trim() : "",
      images,
      sizes: sanitizeSizes(body.sizes),
      variants,
      isNewArrival: Boolean(body.isNewArrival),
      isBestSeller: Boolean(body.isBestSeller),
      inStock,
      isActive,
      archived,
    };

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

    const body = req.body || {};
    const updates = {};

    if (body.slug !== undefined) {
      const slug = slugifyTitle(body.slug);
      if (!slug) {
        return res.status(400).json({ success: false, message: "Invalid slug." });
      }
      updates.slug = slug;
    }

    if (body.title !== undefined) {
      const title = String(body.title).trim();
      if (!title) {
        return res.status(400).json({ success: false, message: "title cannot be empty." });
      }
      updates.title = title;
    }

    if (body.subtitle !== undefined) {
      updates.subtitle = String(body.subtitle).trim();
    }

    if (body.category !== undefined) {
      const category = String(body.category).trim();
      if (!CATEGORIES.has(category)) {
        return res.status(400).json({
          success: false,
          message: "category must be one of Women, Men, Accessories, Footwear.",
        });
      }
      updates.category = category;
    }

    if (body.priceNpr !== undefined) {
      updates.priceNpr = normalizePriceNpr(body.priceNpr);
    }

    if (body.description !== undefined) {
      updates.description = String(body.description).trim();
    }

    if (body.composition !== undefined) {
      updates.composition = String(body.composition).trim();
    }

    if (body.images !== undefined) {
      updates.images = sanitizeImages(body.images, PLACEHOLDER_IMAGE);
    }

    if (body.sizes !== undefined) {
      updates.sizes = sanitizeSizes(body.sizes);
    }

    if (typeof body.isNewArrival === "boolean") {
      updates.isNewArrival = body.isNewArrival;
    }

    if (typeof body.isBestSeller === "boolean") {
      updates.isBestSeller = body.isBestSeller;
    }

    if (typeof body.inStock === "boolean") {
      updates.inStock = body.inStock;
    }

    if (typeof body.isActive === "boolean" && body.archived === undefined) {
      updates.isActive = body.isActive;
      updates.archived = !body.isActive;
    } else if (typeof body.archived === "boolean" && body.isActive === undefined) {
      updates.archived = body.archived;
      updates.isActive = !body.archived;
    } else {
      if (typeof body.isActive === "boolean") updates.isActive = body.isActive;
      if (typeof body.archived === "boolean") updates.archived = body.archived;
    }

    if (body.variants !== undefined) {
      const fallbackImage =
        (Array.isArray(updates.images) && updates.images[0]) ||
        (Array.isArray(existingProduct.images) && existingProduct.images[0]) ||
        PLACEHOLDER_IMAGE;
      const sanitized = sanitizeVariants(
        body.variants,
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
      if (updates.inStock === undefined) {
        const totalStock = sanitized.reduce((sum, v) => sum + v.stock, 0);
        updates.inStock = totalStock > 0;
      }
    }

    const product = await Product.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({ success: true, product });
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
import express from "express";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import { protect } from "../middleware/auth.js";
import { adminOnly } from "../middleware/adminOnly.js";

const router = express.Router();

router.use(protect, adminOnly);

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
    ];

    const updates = {};
    for (const key of allowedFields) {
      if (req.body?.[key] !== undefined) {
        updates[key] = key === "priceNpr" ? Number(req.body[key]) : req.body[key];
      }
    }

    const product = await Product.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    return res.status(200).json({ success: true, product });
  } catch (err) {
    if (err?.name === "ValidationError") {
      return res.status(400).json({ success: false, message: err.message });
    }
    next(err);
  }
});

// DELETE /api/admin/products/:id
router.delete("/products/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid product ID." });
    }

    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    return res.status(200).json({ success: true, deletedId: deleted._id });
  } catch (err) {
    next(err);
  }
});

export default router;
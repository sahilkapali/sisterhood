const express = require("express");
const Product = require("../models/Product");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const filter = {
      isActive: { $ne: false },
      archived: { $ne: true },
    };

    if (typeof req.query.category === "string" && req.query.category.trim()) {
      filter.category = req.query.category.trim();
    }

    const products = await Product.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ products });
  } catch (err) {
    console.error("GET /api/products error:", err);
    return res.status(500).json({ message: "Failed to load products." });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      isActive: { $ne: false },
      archived: { $ne: true },
    }).lean();

    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }
    return res.json({ product });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ message: "Invalid product ID." });
    }
    console.error("GET /api/products/:id error:", err);
    return res.status(500).json({ message: "Failed to load product." });
  }
});

module.exports = router;
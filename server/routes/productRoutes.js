import express from "express";
import mongoose from "mongoose";
import Product from "../models/Product.js";

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const { category, search, sort } = req.query;
    const filter = {};

    if (category && category !== "All") {
      filter.category = category;
    }

    if (search && String(search).trim()) {
      const q = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(q, "i");
      filter.$or = [
        { title: regex },
        { subtitle: regex },
        { description: regex },
        { category: regex },
      ];
    }

    let sortSpec = { createdAt: -1 };
    if (sort === "price_asc") sortSpec = { priceNpr: 1 };
    if (sort === "price_desc") sortSpec = { priceNpr: -1 };
    if (sort === "featured") sortSpec = { isBestSeller: -1, createdAt: -1 };

    const products = await Product.find(filter).sort(sortSpec);
    return res.json({ products });
  } catch (err) {
    next(err);
  }
});

router.get("/:idOrSlug", async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const query = mongoose.Types.ObjectId.isValid(idOrSlug)
      ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug }] }
      : { slug: idOrSlug };

    const product = await Product.findOne(query);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    return res.json({ product });
  } catch (err) {
    next(err);
  }
});

export default router;
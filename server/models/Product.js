import mongoose from "mongoose";

const variantSchema = new mongoose.Schema(
  {
    colorName: { type: String, required: true, trim: true },
    hex: { type: String, required: true, trim: true },
    image: { type: String, default: "" },
    stock: { type: Number, default: 10, min: 0 },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: "" },
    category: {
      type: String,
      required: true,
      enum: ["Women", "Men", "Accessories", "Heritage", "Sets"],
    },
    priceNpr: {
      type: Number,
      required: true,
      min: [100, "priceNpr must be at least 100 NPR"],
      validate: {
        validator: Number.isInteger,
        message: "priceNpr must be an integer",
      },
    },
    description: { type: String, default: "" },
    composition: { type: String, default: "" },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0 && arr.every(Boolean),
        message: "At least one non-empty image URL is required",
      },
    },
    sizes: { type: [String], default: ["XS", "S", "M", "L", "XL"] },
    variants: { type: [variantSchema], default: [] },
    isNewArrival: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    inStock: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Matches GET /api/products?category=...&sort=featured and default sort
productSchema.index({ category: 1, isBestSeller: -1, createdAt: -1 });
productSchema.index({ isBestSeller: -1, createdAt: -1 });
productSchema.index({ priceNpr: 1 });

export default mongoose.model("Product", productSchema);
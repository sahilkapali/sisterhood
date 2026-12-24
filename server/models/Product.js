import mongoose from "mongoose";

const CATEGORIES = ["Women", "Men", "Accessories", "Footwear"];

const variantSchema = new mongoose.Schema(
  {
    colorName: {
      type: String,
      required: [true, "Variant colorName is required."],
      trim: true,
    },
    hex: {
      type: String,
      default: "#d7ae68",
      trim: true,
      match: [/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Variant hex must be a valid hex color."],
    },
    image: {
      type: String,
      default: "",
      trim: true,
    },
    stock: {
      type: Number,
      default: 0,
      min: [0, "Variant stock cannot be negative."],
      validate: {
        validator: Number.isInteger,
        message: "Variant stock must be an integer.",
      },
    },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: [true, "Product slug is required."],
      unique: true,
      trim: true,
      lowercase: true,
    },
    title: {
      type: String,
      required: [true, "Product title is required."],
      trim: true,
    },
    subtitle: {
      type: String,
      default: "",
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Product category is required."],
      enum: {
        values: CATEGORIES,
        message: "{VALUE} is not a valid category.",
      },
      index: true,
    },
    priceNpr: {
      type: Number,
      required: [true, "Product priceNpr is required."],
      min: [100, "priceNpr must be at least 100."],
      validate: {
        validator: Number.isInteger,
        message: "priceNpr must be an integer.",
      },
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    composition: {
      type: String,
      default: "",
      trim: true,
    },
    images: {
      type: [String],
      default: [],
    },
    sizes: {
      type: [String],
      default: [],
    },
    variants: {
      type: [variantSchema],
      default: [],
    },
    isNewArrival: {
      type: Boolean,
      default: false,
    },
    isBestSeller: {
      type: Boolean,
      default: false,
    },
    inStock: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    archived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

productSchema.index({ isActive: 1, archived: 1, category: 1, createdAt: -1 });
productSchema.index({ isActive: 1, archived: 1, isBestSeller: 1 });

const Product = mongoose.model("Product", productSchema);

export default Product;
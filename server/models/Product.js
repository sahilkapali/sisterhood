import mongoose from "mongoose";

const variantSchema = new mongoose.Schema(
  {
    colorName: { type: String, required: true },
    hex: { type: String, required: true },
    image: { type: String, default: "" },
    stock: { type: Number, default: 10, min: 0 },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: "" },
    category: {
      type: String,
      required: true,
      enum: ["Women", "Men", "Accessories", "Heritage", "Sets"],
    },
    priceNpr: { type: Number, required: true, min: 0 },
    description: { type: String, default: "" },
    composition: { type: String, default: "" },
    images: { type: [String], default: [] },
    sizes: { type: [String], default: ["XS", "S", "M", "L", "XL"] },
    variants: { type: [variantSchema], default: [] },
    isNewArrival: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    inStock: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("Product", productSchema);
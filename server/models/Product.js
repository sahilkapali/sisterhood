const mongoose = require("mongoose");

const variantSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, trim: true },
    size: { type: String, default: "Standard", trim: true },
    color: { type: String, default: "Default", trim: true },
    priceNpr: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, validate: { validator: Number.isInteger, message: "Variant stock must be an integer." } },
    image: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, default: "General", trim: true, index: true },
    priceNpr: { type: Number, required: true, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    image: { type: String, default: "", trim: true },
    variants: { type: [variantSchema], default: [] },
    isActive: { type: Boolean, default: true, index: true },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.index({ isActive: 1, category: 1, createdAt: -1 });

module.exports = mongoose.model("Product", productSchema);
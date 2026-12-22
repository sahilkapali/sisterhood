import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    slug: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    colorName: { type: String, default: "", trim: true },
    size: { type: String, default: "M", trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPriceNpr: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, trim: true },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    items: { type: [orderItemSchema], required: true },
    deliveryZone: {
      type: String,
      enum: ["kathmandu_valley", "outside_valley"],
      default: "kathmandu_valley",
    },
    subtotalNpr: { type: Number, required: true, min: 0 },
    shippingFeeNpr: { type: Number, required: true, min: 0 },
    totalNpr: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: ["cod", "esewa_sandbox", "khalti_sandbox"],
      default: "cod",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },
    status: {
      type: String,
      enum: ["placed", "confirmed", "dispatched", "delivered", "cancelled"],
      default: "placed",
    },
    shippingAddress: {
      fullName: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      addressLine: { type: String, required: true, trim: true },
    },
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);
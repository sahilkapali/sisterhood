import mongoose from "mongoose";

const intValidator = {
  validator: Number.isInteger,
  message: "Value must be an integer",
};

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
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: intValidator,
    },
    unitPriceNpr: {
      type: Number,
      required: true,
      min: 0,
      validate: intValidator,
    },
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
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "Order must contain at least one item",
      },
    },
    deliveryZone: {
      type: String,
      enum: ["kathmandu_valley", "outside_valley"],
      default: "kathmandu_valley",
    },
    subtotalNpr: {
      type: Number,
      required: true,
      min: 0,
      validate: intValidator,
    },
    shippingFeeNpr: {
      type: Number,
      required: true,
      min: 0,
      validate: intValidator,
    },
    totalNpr: {
      type: Number,
      required: true,
      min: 0,
      validate: intValidator,
    },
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
    paymentRef: { type: String, default: "", trim: true },
    idempotencyKey: { type: String, trim: true },
    status: {
      type: String,
      enum: ["placed", "confirmed", "dispatched", "delivered", "cancelled"],
      default: "placed",
    },
    restockedAt: { type: Date, default: null },
    shippingAddress: {
      fullName: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      district: { type: String, default: "", trim: true },
      city: { type: String, required: true, trim: true },
      addressLine: { type: String, required: true, trim: true },
    },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index(
  { user: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: "string", $gt: "" },
    },
  }
);

export default mongoose.model("Order", orderSchema);
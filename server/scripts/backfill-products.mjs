import "dotenv/config";
import mongoose from "mongoose";

const apply = process.argv.includes("--apply");

const CATEGORIES = new Set(["Women", "Men", "Accessories", "Footwear"]);
const PLACEHOLDER_IMAGE = "/images/placeholder-piece.jpg";

// Manual NPR mapping for the 12 3-digit items (keeps existing NPR items untouched)
const PRICE_FIX_NPR = {
  "aurelia-gown": 18500,
  "monolith-suit": 22000,
  "lumiere-arc-bag": 8500,
  "solstice-boot": 11500,
  "nocturne-trench": 19500,
  "celeste-midi": 10500,
  "vesper-loafer": 8900,
  "orbite-acc": 4200,
  "atelier-tux": 24500,
  "glacier-parka": 16500,
  "kinetix-tote": 9200,
  "lumiere-mule": 6800,
};

function normalizeSlug(doc) {
  if (typeof doc.slug === "string" && doc.slug.trim()) {
    return doc.slug.trim().toLowerCase();
  }
  const base = String(doc.title || doc.name || "piece")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base}-${String(doc._id).slice(-4)}`;
}

function normalizeHex(rawHex) {
  if (typeof rawHex === "string" && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(rawHex.trim())) {
    return rawHex.trim();
  }
  return "#d7ae68";
}

await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
const col = mongoose.connection.collection("products");
const docs = await col.find({}).toArray();

const ops = [];
for (const doc of docs) {
  const setFields = {};
  const imgs = Array.isArray(doc.images) ? doc.images.filter(Boolean) : [];
  const fallbackImg = imgs[0] || (typeof doc.image === "string" && doc.image.trim()) || PLACEHOLDER_IMAGE;

  // 0. Ensure slug is present and lowercased
  const normalizedSlug = normalizeSlug(doc);
  if (doc.slug !== normalizedSlug) {
    setFields.slug = normalizedSlug;
  }

  // 1. Migrate legacy "Heritage" category to "Footwear"
  if (doc.category === "Heritage") {
    setFields.category = "Footwear";
  } else if (!CATEGORIES.has(doc.category)) {
    setFields.category = "Women";
  }

  // 2. Ensure title and subtitle align with contract
  if (!doc.title && typeof doc.name === "string" && doc.name.trim()) {
    setFields.title = doc.name.trim();
  }
  if (typeof doc.subtitle !== "string") {
    setFields.subtitle = "";
  }

  // 3. Backfill contract booleans and arrays
  if (typeof doc.isActive !== "boolean") setFields.isActive = true;
  if (typeof doc.archived !== "boolean") setFields.archived = false;
  if (typeof doc.isNewArrival !== "boolean") setFields.isNewArrival = false;
  if (typeof doc.isBestSeller !== "boolean") setFields.isBestSeller = false;
  if (!Array.isArray(doc.sizes)) setFields.sizes = [];
  if (imgs.length === 0) setFields.images = [PLACEHOLDER_IMAGE];

  // 4. Normalize variants (preserve colorName, hex, stock; backfill image)
  if (Array.isArray(doc.variants) && doc.variants.length > 0) {
    let changed = false;
    const nextVariants = doc.variants.map((v, idx) => {
      const colorName = String(v?.colorName ?? v?.color ?? `Variant ${idx + 1}`).trim();
      const hex = normalizeHex(v?.hex);
      const image = (typeof v?.image === "string" && v.image.trim()) || imgs[idx] || fallbackImg;
      const stock = Number.isInteger(v?.stock) && v.stock >= 0 ? v.stock : 0;

      if (
        v?.colorName !== colorName ||
        v?.hex !== hex ||
        v?.image !== image ||
        v?.stock !== stock
      ) {
        changed = true;
      }

      return {
        colorName,
        hex,
        image,
        stock,
      };
    });

    if (changed) {
      setFields.variants = nextVariants;
    }

    const totalStock = nextVariants.reduce((sum, v) => sum + v.stock, 0);
    const computedInStock = totalStock > 0;
    if (doc.inStock !== computedInStock) {
      setFields.inStock = computedInStock;
    }
  } else if (typeof doc.inStock !== "boolean") {
    setFields.inStock = true;
  }

  // 5. Apply manual NPR price fix if listed (or clamp legacy < 100)
  const targetPrice = PRICE_FIX_NPR[normalizedSlug];
  if (targetPrice && doc.priceNpr !== targetPrice) {
    setFields.priceNpr = targetPrice;
  } else if (typeof doc.priceNpr === "number" && doc.priceNpr < 100) {
    setFields.priceNpr = 100;
  }

  if (Object.keys(setFields).length > 0) {
    ops.push({
      updateOne: {
        filter: { _id: doc._id },
        update: { $set: setFields },
      },
    });
  }
}

console.log(`Mode: ${apply ? "APPLY" : "DRY-RUN"} | Planned updates: ${ops.length}`);
for (const op of ops) {
  console.log(op.updateOne.filter._id, op.updateOne.update.$set);
}

if (apply && ops.length > 0) {
  const res = await col.bulkWrite(ops);
  console.log("Modified:", res.modifiedCount);
}

await mongoose.disconnect();
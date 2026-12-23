import "dotenv/config";
import mongoose from "mongoose";

const apply = process.argv.includes("--apply");

// Manual NPR mapping for the 12 3-digit items (keeps the 3 existing NPR items untouched)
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

await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
const col = mongoose.connection.collection("products");
const docs = await col.find({}).toArray();

const ops = [];
for (const doc of docs) {
  const setFields = {};
  const imgs = (doc.images || []).filter(Boolean);

  // 1. Backfill empty variant images from doc.images
  if (Array.isArray(doc.variants) && imgs.length > 0) {
    let changed = false;
    const nextVariants = doc.variants.map((v, idx) => {
      if (!v.image) {
        changed = true;
        return { ...v, image: imgs[idx] ?? imgs[0] };
      }
      return v;
    });
    if (changed) setFields.variants = nextVariants;
  }

  // 2. Apply manual NPR price fix if listed
  if (PRICE_FIX_NPR[doc.slug] && doc.priceNpr !== PRICE_FIX_NPR[doc.slug]) {
    setFields.priceNpr = PRICE_FIX_NPR[doc.slug];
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
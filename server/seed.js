import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import Product from "./models/Product.js";

dotenv.config();

const INITIAL_PRODUCTS = [
  {
    slug: "aurelia-gown",
    title: "Kailash Zari & Silk Organza Gown",
    subtitle: "Patan Zari & Silk Weave",
    category: "Women",
    priceNpr: 18500,
    description:
      "Fluid evening silhouette draped in luminous silk organza with warm metallic zari sheen inspired by Patan temple brasswork.",
    composition:
      "100% Hand-loomed Mulberry Silk & Zari Thread - Lalitpur, Nepal",
    images: [
      "/assets/products/aurelia-gown-1.jpg",
      "/assets/products/aurelia-gown-2.jpg",
    ],
    sizes: ["XS", "S", "M", "L"],
    variants: [
      { colorName: "Champagne Zari", hex: "#d7ae68", stock: 10 },
      { colorName: "Dhaka Crimson", hex: "#8b232e", stock: 10 },
      { colorName: "Ivory Silk", hex: "#f4efe6", stock: 10 },
    ],
    isNewArrival: true,
    isBestSeller: true,
    inStock: true,
    isActive: true,
    archived: false,
  },
  {
    slug: "monolith-suit",
    title: "Bhaktapur Charcoal Double-Breasted Suit",
    subtitle: "Bhaktapur Tailored Wool",
    category: "Men",
    priceNpr: 22000,
    description:
      "Architectural peak-lapel double-breasted suit structured with clean shoulders and warm bronze-charcoal undertones.",
    composition: "Himalayan Merino & Raw Silk Blend - Kathmandu, Nepal",
    images: [
      "/assets/products/monolith-suit-1.jpg",
      "/assets/products/monolith-suit-2.jpg",
    ],
    sizes: ["S", "M", "L", "XL"],
    variants: [
      { colorName: "Kathmandu Slate", hex: "#2b303a", stock: 10 },
      { colorName: "Terracotta Bronze", hex: "#9b5a34", stock: 10 },
      { colorName: "Obsidian", hex: "#171412", stock: 10 },
    ],
    isNewArrival: false,
    isBestSeller: true,
    inStock: true,
    isActive: true,
    archived: false,
  },
  {
    slug: "lumiere-arc-bag",
    title: "Mithila Crescent Calfskin Bag",
    subtitle: "Patan Brass Clasp Edition",
    category: "Accessories",
    priceNpr: 8500,
    description:
      "Sculpted crescent shoulder bag anchored by a solid sand-cast brass lock crafted in Patan.",
    composition: "Full-Grain Calfskin & Hand-Cast Patan Brass Clasp",
    images: [
      "/assets/products/lumiere-arc-bag-1.jpg",
      "/assets/products/lumiere-arc-bag-2.jpg",
    ],
    sizes: ["One Size"],
    variants: [
      { colorName: "Obsidian & Raw Silk", hex: "#1b1816", stock: 10 },
      { colorName: "Dhaka Crimson", hex: "#8b232e", stock: 10 },
      { colorName: "Sandalwood", hex: "#c29b6b", stock: 10 },
    ],
    isNewArrival: true,
    isBestSeller: true,
    inStock: true,
    isActive: true,
    archived: false,
  },
  {
    slug: "solstice-boot",
    title: "Mustang Faceted Calfskin Boot",
    subtitle: "High-Altitude Leather Craft",
    category: "Footwear",
    priceNpr: 11500,
    description:
      "Knee-high structured leather boot grounded on a geometric heel built for crisp mountain evenings.",
    composition: "Supple Calfskin Upper, Leather Sole & Faceted Heel",
    images: [
      "/assets/products/solstice-boot-1.jpg",
      "/assets/products/solstice-boot-2.jpg",
    ],
    sizes: ["36", "37", "38", "39", "40"],
    variants: [
      { colorName: "Obsidian Black", hex: "#161412", stock: 10 },
      { colorName: "Espresso Bronze", hex: "#5c3c24", stock: 10 },
    ],
    isNewArrival: true,
    isBestSeller: false,
    inStock: true,
    isActive: true,
    archived: false,
  },
  {
    slug: "nocturne-trench",
    title: "Lo Manthang Cashmere Trench Overcoat",
    subtitle: "Chyangra Cashmere Blend",
    category: "Men",
    priceNpr: 19500,
    description:
      "Full-length belted overcoat crafted for high-altitude winds with a dense herringbone weave.",
    composition: "70% Himalayan Cashmere, 30% Fine Wool",
    images: [
      "/assets/products/nocturne-trench-1.jpg",
      "/assets/products/nocturne-trench-2.jpg",
    ],
    sizes: ["S", "M", "L", "XL"],
    variants: [
      { colorName: "Burnished Bronze", hex: "#9c6f35", stock: 10 },
      { colorName: "Deep Charcoal", hex: "#23201e", stock: 10 },
    ],
    isNewArrival: false,
    isBestSeller: true,
    inStock: true,
    isActive: true,
    archived: false,
  },
  {
    slug: "celeste-midi",
    title: "Lumbini Draped Raw Silk Midi Dress",
    subtitle: "Mulberry Silk Satin",
    category: "Women",
    priceNpr: 10500,
    description:
      "Asymmetric cowl-draped midi dress cut on the bias for quiet architectural poise.",
    composition: "100% Heavyweight Mulberry Silk Satin",
    images: [
      "/assets/products/celeste-midi-1.jpg",
      "/assets/products/celeste-midi-2.jpg",
    ],
    sizes: ["XS", "S", "M", "L"],
    variants: [
      { colorName: "Lotus Ivory", hex: "#f5efe4", stock: 10 },
      { colorName: "Warm Champagne", hex: "#d8b473", stock: 10 },
    ],
    isNewArrival: true,
    isBestSeller: false,
    inStock: true,
    isActive: true,
    archived: false,
  },
  {
    slug: "vesper-loafer",
    title: "Durbar Brass-Bit Leather Loafer",
    subtitle: "Hand-Finished Brass Bit",
    category: "Footwear",
    priceNpr: 8900,
    description:
      "Clean-lined dress loafer accented with an antique brushed brass ornament.",
    composition: "Box Calfskin Leather with Brushed Brass Bit",
    images: [
      "/assets/products/vesper-loafer-1.jpg",
      "/assets/products/vesper-loafer-2.jpg",
    ],
    sizes: ["39", "40", "41", "42", "43"],
    variants: [
      { colorName: "Obsidian", hex: "#161412", stock: 10 },
      { colorName: "Chestnut", hex: "#6b3e26", stock: 10 },
    ],
    isNewArrival: false,
    isBestSeller: true,
    inStock: true,
    isActive: true,
    archived: false,
  },
  {
    slug: "orbite-acc",
    title: "Patan Hammered Brass Cuff & Frame Set",
    subtitle: "Patan Metal & Acetate",
    category: "Accessories",
    priceNpr: 4200,
    description:
      "Sculpted open cuff bracelet paired with warm champagne-tinted architectural eyewear.",
    composition: "Hand-Forged Brass Cuff & Acetate Frames",
    images: [
      "/assets/products/orbite-acc-1.jpg",
      "/assets/products/orbite-acc-2.jpg",
    ],
    sizes: ["One Size"],
    variants: [
      { colorName: "Antique Brass & Amber", hex: "#b58636", stock: 10 },
    ],
    isNewArrival: false,
    isBestSeller: false,
    inStock: true,
    isActive: true,
    archived: false,
  },
  {
    slug: "atelier-tux",
    title: "Singha Darbar Shawl-Lapel Tuxedo",
    subtitle: "Kathmandu Evening Cut",
    category: "Men",
    priceNpr: 24500,
    description:
      "Refined evening tuxedo tailored with clean lines and silk-faced shawl lapels.",
    composition: "Barathea Wool with Silk Satin Shawl Lapels",
    images: [
      "/assets/products/atelier-tux-1.jpg",
      "/assets/products/atelier-tux-2.jpg",
    ],
    sizes: ["S", "M", "L", "XL"],
    variants: [
      { colorName: "Midnight Slate", hex: "#1c222d", stock: 10 },
      { colorName: "Obsidian", hex: "#151210", stock: 10 },
    ],
    isNewArrival: false,
    isBestSeller: false,
    inStock: true,
    isActive: true,
    archived: false,
  },
  {
    slug: "glacier-parka",
    title: "Khumbu Shearling & Felted Wool Coat",
    subtitle: "Felted Himalayan Wool",
    category: "Women",
    priceNpr: 16500,
    description:
      "High-altitude winter coat pairing dense felted wool with warm shearling trim.",
    composition: "Felted Wool, Shearling Collar & Brass Clasps",
    images: [
      "/assets/products/glacier-parka-1.jpg",
      "/assets/products/glacier-parka-2.jpg",
    ],
    sizes: ["XS", "S", "M", "L"],
    variants: [
      { colorName: "Snow Ivory & Bronze Wool", hex: "#e8dfd1", stock: 10 },
    ],
    isNewArrival: true,
    isBestSeller: false,
    inStock: true,
    isActive: true,
    archived: false,
  },
  {
    slug: "kinetix-tote",
    title: "Thamel Pebbled Leather Atelier Tote",
    subtitle: "Dhaka-Lined Leather Tote",
    category: "Accessories",
    priceNpr: 9200,
    description:
      "Structured vertical tote lined with subtle Dhaka weave and reinforced brass rivets.",
    composition: "Pebbled Full-Grain Leather with Dhaka Weave Pocket",
    images: [
      "/assets/products/kinetix-tote-1.jpg",
      "/assets/products/kinetix-tote-2.jpg",
    ],
    sizes: ["One Size"],
    variants: [
      { colorName: "Charcoal Slate", hex: "#262523", stock: 10 },
      { colorName: "Saddle Tan", hex: "#9c6234", stock: 10 },
    ],
    isNewArrival: false,
    isBestSeller: true,
    inStock: true,
    isActive: true,
    archived: false,
  },
  {
    slug: "lumiere-mule",
    title: "Indra Chowk Silk Satin Evening Mule",
    subtitle: "Loomed Silk Evening Heel",
    category: "Footwear",
    priceNpr: 6800,
    description:
      "Cross-draped silk evening mule balanced on a slender sculptural heel.",
    composition: "Draped Silk Satin Upper with Leather Insole",
    images: [
      "/assets/products/lumiere-mule-1.jpg",
      "/assets/products/lumiere-mule-2.jpg",
    ],
    sizes: ["36", "37", "38", "39", "40"],
    variants: [
      { colorName: "Champagne Zari", hex: "#d7ae68", stock: 10 },
      { colorName: "Crimson Silk", hex: "#8b232e", stock: 10 },
    ],
    isNewArrival: false,
    isBestSeller: false,
    inStock: true,
    isActive: true,
    archived: false,
  },
];

async function seed() {
  await connectDB();

  for (const item of INITIAL_PRODUCTS) {
    await Product.findOneAndUpdate(
      { slug: item.slug },
      { $setOnInsert: item },
      { upsert: true, returnDocument: "after", runValidators: true }
    );
  }

  console.log(`Seeded ${INITIAL_PRODUCTS.length} products (insert-only).`);
  await mongoose.connection.close();
}

seed().catch(async (err) => {
  console.error("Seed failed:", err);
  await mongoose.connection.close();
  process.exit(1);
});
export const DEFAULT_SIZES = ["XS", "S", "M", "L", "XL"];

export const FIT_MEASUREMENTS_CM = [
  { size: "XS", chest: "81", waist: "64", length: "114" },
  { size: "S", chest: "86", waist: "69", length: "116" },
  { size: "M", chest: "91", waist: "74", length: "118" },
  { size: "L", chest: "97", waist: "80", length: "120" },
  { size: "XL", chest: "103", waist: "86", length: "122" },
];

export const SIZE_GUIDES_BY_CATEGORY = {
  Women: [
    { size: "XS", metricA: "81", metricB: "64", metricC: "114" },
    { size: "S", metricA: "86", metricB: "69", metricC: "116" },
    { size: "M", metricA: "91", metricB: "74", metricC: "118" },
    { size: "L", metricA: "97", metricB: "80", metricC: "120" },
    { size: "XL", metricA: "103", metricB: "86", metricC: "122" },
  ],
  Men: [
    { size: "S", metricA: "92", metricB: "78", metricC: "74" },
    { size: "M", metricA: "98", metricB: "84", metricC: "76" },
    { size: "L", metricA: "104", metricB: "90", metricC: "78" },
    { size: "XL", metricA: "110", metricB: "96", metricC: "80" },
  ],
  Footwear: [
    { size: "36", metricA: "23.0", metricB: "8.5", metricC: "Women EU" },
    { size: "37", metricA: "23.7", metricB: "8.7", metricC: "Women EU" },
    { size: "38", metricA: "24.3", metricB: "8.9", metricC: "Women EU" },
    { size: "39", metricA: "25.0", metricB: "9.1", metricC: "Unisex EU" },
    { size: "40", metricA: "25.7", metricB: "9.3", metricC: "Unisex EU" },
    { size: "41", metricA: "26.3", metricB: "9.6", metricC: "Men EU" },
    { size: "42", metricA: "27.0", metricB: "9.8", metricC: "Men EU" },
    { size: "43", metricA: "27.7", metricB: "10.0", metricC: "Men EU" },
  ],
  Accessories: [
    { size: "One Size", metricA: "Adjustable", metricB: "Patan Brass", metricC: "Daily" },
  ],
};

export function getSizeGuideForCategory(category) {
  if (category && SIZE_GUIDES_BY_CATEGORY[category]) {
    return SIZE_GUIDES_BY_CATEGORY[category];
  }
  return FIT_MEASUREMENTS_CM.map((row) => ({
    size: row.size,
    metricA: row.chest,
    metricB: row.waist,
    metricC: row.length,
  }));
}

export function formatMeasure(cmValue, unit) {
  const num = Number(cmValue);
  if (!Number.isFinite(num)) return cmValue;
  if (unit === "in") {
    return `${(num / 2.54).toFixed(1)}"`;
  }
  return `${num} cm`;
}

export function extractSizes(product) {
  if (Array.isArray(product?.sizes) && product.sizes.length > 0) {
    const cleaned = product.sizes
      .map((s) => (typeof s === "string" ? s.trim() : s?.name || String(s || "").trim()))
      .filter(Boolean);
    if (cleaned.length > 0) return cleaned;
  }
  if (product?.category === "Footwear") {
    return ["36", "37", "38", "39", "40", "41", "42", "43"];
  }
  if (product?.category === "Accessories") {
    return ["One Size"];
  }
  return DEFAULT_SIZES;
}

export function resolveInitialSize(product) {
  const available = extractSizes(product);
  if (product?.defaultSize && available.includes(product.defaultSize)) {
    return product.defaultSize;
  }
  if (available.includes("M")) return "M";
  if (available.includes("38")) return "38";
  return available[0] || "M";
}

export function extractGallery(product) {
  if (!product) return [];
  const variantImages = Array.isArray(product.variants)
    ? product.variants.map((v) => (typeof v === "string" ? v : v?.image))
    : [];
  const raw = [
    product.image,
    ...(Array.isArray(product.images) ? product.images : []),
    ...variantImages,
    ...(Array.isArray(product.gallery) ? product.gallery : []),
    ...(Array.isArray(product.angles) ? product.angles : []),
  ]
    .map((entry) =>
      typeof entry === "string" ? entry.trim() : entry?.url || entry?.src || ""
    )
    .filter(Boolean);

  return [...new Set(raw)];
}

export function extractShades(product) {
  if (!product) return [];
  const list = Array.isArray(product.variants) && product.variants.length > 0
    ? product.variants
    : product.colors || product.shades || [];
  if (!Array.isArray(list)) return [];

  return list
    .map((item, idx) => {
      if (typeof item === "string") {
        return {
          id: `${item}-${idx}`,
          name: item,
          swatch: "#d7ae68",
          image: null,
          stock: null,
        };
      }
      const name = (item.colorName || item.name || item.label || "").trim();
      return {
        id: item.id || name || `shade-${idx}`,
        name,
        swatch: item.hex || item.color || "#d7ae68",
        image: item.image || item.url || null,
        stock: typeof item.stock === "number" ? item.stock : null,
      };
    })
    .filter((s) => Boolean(s.name));
}
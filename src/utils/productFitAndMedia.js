export const DEFAULT_SIZES = ["XS", "S", "M", "L", "XL"];

export const FIT_MEASUREMENTS_CM = [
  { size: "XS", chest: "81", waist: "64", length: "114" },
  { size: "S", chest: "86", waist: "69", length: "116" },
  { size: "M", chest: "91", waist: "74", length: "118" },
  { size: "L", chest: "97", waist: "80", length: "120" },
  { size: "XL", chest: "103", waist: "86", length: "122" },
];

export function formatMeasure(cmValue, unit) {
  const num = Number(cmValue);
  if (Number.isNaN(num)) return cmValue;
  if (unit === "in") {
    return `${(num / 2.54).toFixed(1)}"`;
  }
  return `${num} cm`;
}

export function extractSizes(product) {
  if (Array.isArray(product?.sizes) && product.sizes.length > 0) {
    return product.sizes.map((s) =>
      typeof s === "string" ? s : s?.name || String(s)
    );
  }
  return DEFAULT_SIZES;
}

export function resolveInitialSize(product) {
  const available = extractSizes(product);
  if (product?.defaultSize && available.includes(product.defaultSize)) {
    return product.defaultSize;
  }
  return available.includes("M") ? "M" : available[0] || "M";
}

export function extractGallery(product) {
  if (!product) return [];
  const raw = [
    product.image,
    ...(Array.isArray(product.images) ? product.images : []),
    ...(Array.isArray(product.gallery) ? product.gallery : []),
    ...(Array.isArray(product.angles) ? product.angles : []),
  ]
    .map((entry) =>
      typeof entry === "string" ? entry : entry?.url || entry?.src
    )
    .filter(Boolean);

  return [...new Set(raw)];
}

export function extractShades(product) {
  if (!product) return [];
  const list = product.colors || product.shades || product.variants || [];
  if (!Array.isArray(list)) return [];
  return list
    .map((item, idx) => {
      if (typeof item === "string") {
        return { id: `${item}-${idx}`, name: item, swatch: null, image: null };
      }
      return {
        id: item.id || item.name || `shade-${idx}`,
        name: item.name || item.label || `Shade ${idx + 1}`,
        swatch: item.hex || item.color || null,
        image: item.image || item.url || null,
      };
    })
    .filter((s) => Boolean(s.name));
}
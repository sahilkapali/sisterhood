import { useEffect, useState } from "react";
import { apiRequest } from "../utils/api.js";
import { PRODUCTS as LOCAL_PRODUCTS } from "../data/products.js";

const VALID_CATEGORIES = new Set(["Women", "Men", "Accessories", "Footwear"]);

function normalizeCategory(category) {
  if (!category) return "";
  const trimmed = String(category).trim();
  if (VALID_CATEGORIES.has(trimmed)) return trimmed;
  const lower = trimmed.toLowerCase();
  if (lower === "women") return "Women";
  if (lower === "men") return "Men";
  if (lower === "accessories") return "Accessories";
  if (lower === "footwear" || lower === "heritage") return "Footwear";
  return trimmed;
}

export function normalizeProduct(product) {
  if (!product) return null;

  const rawId = product._id || product.id || product.slug;
  if (!rawId) return null;

  const id = String(rawId);
  const slug = String(product.slug || product.id || id).trim().toLowerCase();
  const name = product.name || product.title || "Untitled Product";
  const title = product.title || name;

  const numericPrice = Number(product.priceNpr ?? product.price ?? 0);
  const price = Number.isFinite(numericPrice) ? Math.max(0, Math.round(numericPrice)) : 0;

  const rawImages = [
    ...(Array.isArray(product.images) ? product.images : []),
    ...(Array.isArray(product.gallery) ? product.gallery : []),
    product.image,
  ]
    .map((img) => (typeof img === "string" ? img.trim() : ""))
    .filter(Boolean);
  const images = [...new Set(rawImages)];

  const variants = Array.isArray(product.variants)
    ? product.variants.map((v, idx) => ({
        colorName: String(v?.colorName || v?.name || v?.color || `Variant ${idx + 1}`).trim(),
        hex: v?.hex || "#d7ae68",
        image: (typeof v?.image === "string" && v.image.trim()) || images[idx] || images[0] || "",
        stock: Number.isFinite(Number(v?.stock)) ? Math.max(0, Math.trunc(Number(v.stock))) : 0,
      }))
    : [];

  const colors =
    variants.length > 0
      ? variants.map((variant) => ({
          name: variant.colorName,
          hex: variant.hex,
          image: variant.image,
          stock: variant.stock,
        }))
      : Array.isArray(product.colors)
        ? product.colors.map((c, idx) => ({
            name: typeof c === "string" ? c : c?.name || c?.colorName || `Shade ${idx + 1}`,
            hex: typeof c === "string" ? "#d7ae68" : c?.hex || "#d7ae68",
            image: typeof c === "string" ? "" : c?.image || "",
            stock: typeof c === "string" ? 0 : Number(c?.stock ?? 0),
          }))
        : [];

  const isActive = product.isActive !== false && product.archived !== true;
  const isNewArrival = Boolean(product.isNewArrival ?? product.isNew);
  const isBestSeller = Boolean(product.isBestSeller ?? product.bestSeller);
  const totalVariantStock = variants.reduce((sum, v) => sum + v.stock, 0);
  const inStock =
    product.inStock === false
      ? false
      : variants.length > 0
        ? totalVariantStock > 0
        : true;

  return {
    ...product,
    id,
    productId: product._id || product.productId || null,
    slug,
    name,
    title,
    subtitle: product.subtitle || product.heritageSubtitle || "",
    category: normalizeCategory(product.category),
    price,
    priceNpr: price,
    image: images[0] || product.image || "",
    images,
    gallery: images,
    colors,
    variants,
    sizes: Array.isArray(product.sizes) ? product.sizes : [],
    gender: product.gender || "",
    isNew: isNewArrival,
    isNewArrival,
    isBestSeller,
    inStock,
    isActive,
    archived: Boolean(product.archived),
  };
}

function applyClientFilterAndSort(items, { category, search, sort }) {
  const lowerCategory = String(category || "All").trim().toLowerCase();
  const query = String(search || "").trim().toLowerCase();

  let filtered = items.filter((item) => item && item.isActive !== false);

  if (lowerCategory === "signature") {
    filtered = filtered.filter((item) => item.isBestSeller);
  } else if (lowerCategory && lowerCategory !== "all") {
    const normalized = normalizeCategory(category).toLowerCase();
    filtered = filtered.filter(
      (item) => String(item.category || "").toLowerCase() === normalized
    );
  }

  if (query) {
    filtered = filtered.filter((item) => {
      const haystack = [
        item.title,
        item.name,
        item.subtitle,
        item.slug,
        item.category,
        ...(item.variants || []).map((v) => v.colorName),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }

  const sorted = [...filtered];
  if (sort === "price-asc") {
    sorted.sort((a, b) => a.priceNpr - b.priceNpr);
  } else if (sort === "price-desc") {
    sorted.sort((a, b) => b.priceNpr - a.priceNpr);
  } else if (sort === "newest") {
    sorted.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
  }

  return sorted;
}

export function useProducts({
  category = "All",
  search = "",
  sort = "featured",
} = {}) {
  const [products, setProducts] = useState(() =>
    applyClientFilterAndSort(
      LOCAL_PRODUCTS.map(normalizeProduct).filter(Boolean),
      { category, search, sort }
    )
  );

  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState("local");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadProducts() {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();
      const trimmedCategory = String(category || "").trim();
      const lowerCategory = trimmedCategory.toLowerCase();

      if (trimmedCategory && lowerCategory !== "all") {
        if (lowerCategory === "signature") {
          params.set("signature", "true");
        } else {
          params.set("category", normalizeCategory(trimmedCategory));
        }
      }

      if (search.trim()) {
        params.set("q", search.trim());
      }

      try {
        const query = params.toString();
        const response = await apiRequest(
          `/products${query ? `?${query}` : ""}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(response?.products)) {
          throw new Error("Invalid product response received from the server.");
        }

        const normalizedProducts = response.products
          .map(normalizeProduct)
          .filter(Boolean);

        setProducts(
          applyClientFilterAndSort(normalizedProducts, {
            category: "All", // backend already filtered category/signature
            search: "",
            sort,
          })
        );
        setSource("api");
      } catch (err) {
        if (!active || err?.name === "AbortError") {
          return;
        }

        const fallback = LOCAL_PRODUCTS.map(normalizeProduct).filter(Boolean);
        setProducts(
          applyClientFilterAndSort(fallback, { category, search, sort })
        );
        setSource("local");
        setError(err?.message || "Unable to connect to the product API.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      active = false;
      controller.abort();
    };
  }, [category, search, sort]);

  return {
    products,
    loading,
    source,
    error,
  };
}
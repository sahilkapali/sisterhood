
import { useEffect, useState } from "react";
import { apiRequest } from "../utils/api.js";
import { PRODUCTS as LOCAL_PRODUCTS } from "../data/products.js";

export function normalizeProduct(product) {
  if (!product) return null;

  const rawId = product._id || product.id || product.slug;

  if (!rawId) return null;

  const id = String(rawId);

  const name = product.name || product.title || "Untitled Product";

  const price = Number(
    product.priceNpr ?? product.price ?? 0
  );

  const images = Array.isArray(product.images)
    ? product.images
    : Array.isArray(product.gallery)
      ? product.gallery
      : [];

  const variants = Array.isArray(product.variants)
    ? product.variants
    : [];

  const colors = Array.isArray(product.colors)
    ? product.colors
    : variants.map((variant) => ({
        name: variant.colorName || variant.name || "",
        hex: variant.hex || "#d7ae68",
        image: variant.image || "",
        stock: Number(variant.stock ?? 0),
      }));

  return {
    ...product,

    id,
    productId: product._id || product.productId || null,
    slug: product.slug || id,

    name,
    title: product.title || name,

    price,
    priceNpr: price,

    image: product.image || images[0] || "",
    images,
    gallery: images,

    colors,
    variants,

    sizes: Array.isArray(product.sizes)
      ? product.sizes
      : [],

    gender: product.gender || "",

    isNew: Boolean(
      product.isNew ?? product.isNewArrival
    ),

    isNewArrival: Boolean(
      product.isNewArrival ?? product.isNew
    ),

    isBestSeller: Boolean(
      product.isBestSeller ?? product.bestSeller
    ),

    inStock: product.inStock !== false,
  };
}

export function useProducts({
  category = "All",
  search = "",
  sort = "featured",
} = {}) {
  const [products, setProducts] = useState(() =>
    LOCAL_PRODUCTS.map(normalizeProduct).filter(Boolean)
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

      if (
        category &&
        category.toLowerCase() !== "all" &&
        category.toLowerCase() !== "signature"
      ) {
        params.set("category", category);
      }

      if (search.trim()) {
        params.set("search", search.trim());
      }

      if (sort) {
        params.set("sort", sort);
      }

      try {
        const query = params.toString();

        const response = await apiRequest(
          `/products${query ? `?${query}` : ""}`,
          {
            signal: controller.signal,
          }
        );

        if (!active) return;

        if (!Array.isArray(response.products)) {
          throw new Error(
            "Invalid product response received from the server."
          );
        }

        const normalizedProducts = response.products
          .map(normalizeProduct)
          .filter(Boolean);

        // An empty MongoDB collection is a valid API response.
        setProducts(normalizedProducts);
        setSource("api");
      } catch (err) {
        if (!active || err.name === "AbortError") {
          return;
        }

        setProducts(
          LOCAL_PRODUCTS.map(normalizeProduct).filter(Boolean)
        );

        setSource("local");

        setError(
          err.message || "Unable to connect to the product API."
        );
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

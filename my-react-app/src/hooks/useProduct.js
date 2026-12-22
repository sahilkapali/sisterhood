import { useState, useEffect } from "react";
import { apiRequest } from "../utils/api";
import { PRODUCTS as LOCAL_PRODUCTS } from "../data/products";

export function normalizeProduct(product) {
  if (!product) return null;

  const id = product._id || product.id || product.slug;
  const slug = product.slug || String(id);
  const priceNpr =
    typeof product.priceNpr === "number"
      ? product.priceNpr
      : Number(product.priceNpr ?? product.price ?? 0);

  return {
    ...product,
    id,
    slug,
    priceNpr,
    images: Array.isArray(product.images) ? product.images : [],
    sizes: Array.isArray(product.sizes) ? product.sizes : [],
    variants: Array.isArray(product.variants) ? product.variants : [],
    isNewArrival: Boolean(product.isNewArrival ?? product.isNew),
    isBestSeller: Boolean(product.isBestSeller ?? product.bestSeller),
  };
}

export function useProducts({
  category = "All",
  search = "",
  sort = "featured",
} = {}) {
  const [products, setProducts] = useState(() =>
    (Array.isArray(LOCAL_PRODUCTS) ? LOCAL_PRODUCTS : [])
      .map(normalizeProduct)
      .filter(Boolean)
  );
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState("local");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (category && category !== "All") params.set("category", category);
    if (search.trim()) params.set("search", search.trim());
    if (sort) params.set("sort", sort);

    setLoading(true);
    apiRequest(`/products?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data.products) && data.products.length > 0) {
          setProducts(data.products.map(normalizeProduct).filter(Boolean));
          setSource("api");
        }
      })
      .catch(() => {
        if (!active) return;
        setSource("local");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, search, sort]);

  return { products, loading, source };
}
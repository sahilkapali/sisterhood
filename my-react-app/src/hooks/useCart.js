import { useState, useEffect, useMemo, useCallback } from "react";

const CART_STORAGE_KEY = "sisterhood_bag_v1";
const LEGACY_CART_STORAGE_KEY = "maison_lumiere_bag_v1";

function getProductId(product) {
  return String(
    product?.id ?? product?.slug ?? product?.productId ?? product?._id ?? ""
  );
}

function getProductTitle(product) {
  return product?.title || product?.name || "Untitled Piece";
}

function getProductPriceNpr(product) {
  const num = Number(product?.priceNpr ?? product?.price ?? 0);
  return Number.isFinite(num) ? Math.max(0, num) : 0;
}

function getProductImage(product, fallback = "") {
  if (!product) return fallback;
  return (
    product.image ||
    (Array.isArray(product.images) ? product.images[0] : "") ||
    fallback
  );
}

function buildVariantKey(productId, size, colorName) {
  return `${productId}__${size || "Standard"}__${colorName || "Default"}`;
}

function normalizeStoredItem(item) {
  if (!item || typeof item !== "object") return null;
  const id = getProductId(item);
  if (!id) return null;

  const size = item.size || "Standard";
  const colorName = item.colorName || item.shade || item.color || "Default";
  const title = getProductTitle(item);
  const priceNpr = getProductPriceNpr(item);
  const quantity = Math.max(1, Number(item.quantity) || 1);

  return {
    ...item,
    id,
    slug: item.slug || undefined,
    title,
    name: title,
    category: item.category || "",
    priceNpr,
    price: priceNpr,
    image: getProductImage(item, ""),
    size,
    colorName,
    color: colorName,
    shade: colorName,
    quantity,
    variantKey: item.variantKey || buildVariantKey(id, size, colorName),
  };
}

export function useCart() {
  const [items, setItems] = useState(() => {
    try {
      const saved =
        window.localStorage.getItem(CART_STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_CART_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.map(normalizeStoredItem).filter(Boolean);
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [items]);

  const addItem = useCallback((product, options = {}) => {
    if (!product) return;
    const id = getProductId(product);
    if (!id) return;

    const selectedSize =
      options.size ||
      (Array.isArray(product.sizes) && product.sizes[0]) ||
      (Array.isArray(product.variants) && product.variants[0]?.size) ||
      "Standard";
    const selectedColor =
      options.colorName ||
      options.shade ||
      options.color ||
      (Array.isArray(product.variants) &&
        (product.variants[0]?.colorName || product.variants[0]?.color)) ||
      (Array.isArray(product.shades) && product.shades[0]?.name) ||
      (Array.isArray(product.colors) && product.colors[0]?.name) ||
      "Default";
    const selectedImage = options.image || getProductImage(product, "");
    const quantityToAdd = Math.max(1, Number(options.quantity) || 1);
    const title = getProductTitle(product);
    const priceNpr = getProductPriceNpr(product);
    const variantKey = buildVariantKey(id, selectedSize, selectedColor);

    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.variantKey === variantKey
      );
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantityToAdd,
        };
        return updated;
      }
      return [
        ...prev,
        {
          variantKey,
          id,
          slug: product.slug || undefined,
          title,
          name: title,
          category: product.category || "",
          priceNpr,
          price: priceNpr,
          image: selectedImage,
          size: selectedSize,
          colorName: selectedColor,
          color: selectedColor,
          shade: selectedColor,
          quantity: quantityToAdd,
        },
      ];
    });
  }, []);

  const removeItem = useCallback((variantKey) => {
    setItems((prev) =>
      prev.filter((item) => (item.variantKey || String(item.id)) !== variantKey)
    );
  }, []);

  const updateQuantity = useCallback((variantKey, delta) => {
    setItems((prev) =>
      prev
        .map((item) => {
          const itemKey = item.variantKey || String(item.id);
          return itemKey === variantKey
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item;
        })
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((total, item) => total + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () =>
      items.reduce(
        (total, item) => total + getProductPriceNpr(item) * item.quantity,
        0
      ),
    [items]
  );

  return {
    items,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    itemCount,
    subtotal,
    subtotalNpr: subtotal,
  };
}
import { useState, useEffect, useMemo, useCallback } from "react";

const CART_STORAGE_KEY = "maison_lumiere_bag_v1";

function buildVariantKey(productId, size, shadeOrColor) {
  return `${productId}__${size || "M"}__${shadeOrColor || "Noir"}`;
}

export function useCart() {
  const [items, setItems] = useState(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.map((item) => ({
        ...item,
        variantKey:
          item.variantKey ||
          buildVariantKey(item.id, item.size, item.shade || item.color),
      }));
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
    const selectedSize =
      options.size || (product.sizes && product.sizes[0]) || "M";
    const selectedColor =
      options.shade ||
      options.color ||
      (product.shades && product.shades[0]?.name) ||
      (product.colors && product.colors[0]?.name) ||
      "Noir";
    const selectedImage = options.image || product.image || "";
    const quantityToAdd = Math.max(1, Number(options.quantity) || 1);
    const variantKey = buildVariantKey(
      product.id,
      selectedSize,
      selectedColor
    );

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
          id: product.id,
          name: product.name,
          category: product.category,
          price: product.price,
          image: selectedImage,
          size: selectedSize,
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
    () => items.reduce((total, item) => total + item.price * item.quantity, 0),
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
  };
}
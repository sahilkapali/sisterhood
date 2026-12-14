import { useState, useEffect, useMemo } from 'react';

const CART_STORAGE_KEY = 'maison_lumiere_bag_v1';

export function useCart() {
  const [items, setItems] = useState(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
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

  const addItem = (product, options = {}) => {
    const selectedSize = options.size || (product.sizes && product.sizes[0]) || 'M';
    const selectedColor = options.color || (product.colors && product.colors[0]?.name) || 'Noir';
    const quantityToAdd = options.quantity || 1;
    const variantKey = `${product.id}__${selectedSize}__${selectedColor}`;

    setItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.variantKey === variantKey);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantityToAdd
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
          image: product.image,
          size: selectedSize,
          color: selectedColor,
          quantity: quantityToAdd
        }
      ];
    });
  };

  const removeItem = (variantKey) => {
    setItems((prev) => prev.filter((item) => item.variantKey !== variantKey));
  };

  const updateQuantity = (variantKey, delta) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.variantKey === variantKey
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const clearCart = () => {
    setItems([]);
  };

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
    subtotal
  };
}
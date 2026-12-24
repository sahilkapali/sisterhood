import { useState, useEffect, useCallback } from 'react';

const WISHLIST_STORAGE_KEY = 'maison_lumiere_wishlist_v1';

function readStoredWishlist() {
  if (typeof window === 'undefined') return [];
  try {
    const saved = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.map((id) => String(id)).filter(Boolean))];
  } catch {
    return [];
  }
}

export function useWishlist() {
  const [wishlistIds, setWishlistIds] = useState(() => readStoredWishlist());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        WISHLIST_STORAGE_KEY,
        JSON.stringify(wishlistIds)
      );
    } catch {
      // Ignore storage errors
    }
  }, [wishlistIds]);

  const toggleWishlist = useCallback((productId) => {
    if (productId === null || productId === undefined || productId === '') {
      return;
    }
    const normalizedId = String(productId);
    setWishlistIds((prev) =>
      prev.includes(normalizedId)
        ? prev.filter((id) => id !== normalizedId)
        : [...prev, normalizedId]
    );
  }, []);

  const isWishlisted = useCallback(
    (productId) => {
      if (productId === null || productId === undefined || productId === '') {
        return false;
      }
      return wishlistIds.includes(String(productId));
    },
    [wishlistIds]
  );

  const removeFromWishlist = useCallback((productId) => {
    if (productId === null || productId === undefined || productId === '') {
      return;
    }
    const normalizedId = String(productId);
    setWishlistIds((prev) => prev.filter((id) => id !== normalizedId));
  }, []);

  return {
    wishlistIds,
    wishlistCount: wishlistIds.length,
    toggleWishlist,
    isWishlisted,
    removeFromWishlist,
  };
}
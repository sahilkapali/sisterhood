import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { normalizeNprAmount } from "../utils/formatPrice.js";

const CartContext = createContext(null);

const CART_STORAGE_KEY = "sisterhood_cart";

const KATHMANDU_VALLEY_DISTRICTS = new Set([
  "kathmandu",
  "lalitpur",
  "patan",
  "bhaktapur",
  "kirtipur",
  "madhyapur thimi",
]);

function buildCartItemKey({ slug, productId, colorName, size }) {
  const idPart = String(slug || productId || "").trim().toLowerCase();
  const colorPart = String(colorName || "").trim().toLowerCase();
  const sizePart = String(size || "M").trim().toLowerCase();
  return `${idPart}::${colorPart}::${sizePart}`;
}

function readStoredCart() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function resolveDeliveryZone(district = "", city = "") {
  const normalizedDistrict = String(district).trim().toLowerCase();
  const normalizedCity = String(city).trim().toLowerCase();

  if (normalizedDistrict) {
    return KATHMANDU_VALLEY_DISTRICTS.has(normalizedDistrict)
      ? "kathmandu_valley"
      : "outside_valley";
  }

  if (KATHMANDU_VALLEY_DISTRICTS.has(normalizedCity)) {
    return "kathmandu_valley";
  }

  return "kathmandu_valley";
}

export function computeShippingNpr(zone, subtotalNpr) {
  const safeSubtotal = normalizeNprAmount(subtotalNpr, 0);
  if (safeSubtotal === 0) return 0;
  if (zone === "outside_valley") {
    return safeSubtotal >= 25000 ? 0 : 350;
  }
  return safeSubtotal >= 15000 ? 0 : 150;
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => readStoredCart());
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }, [items]);

  const addItem = useCallback((product, options = {}) => {
    if (!product) return;

    const slug = String(product.slug || product.id || "").trim().toLowerCase();
    const productId = product.productId || product._id || null;
    if (!slug && !productId) return;

    const variants = Array.isArray(product.variants) ? product.variants : [];
    const requestedColor = String(options.colorName || options.color || "").trim();
    const matchedVariant =
      variants.find((v) => v.colorName === requestedColor) || variants[0] || null;

    const colorName = matchedVariant?.colorName || requestedColor || "";
    const maxStock =
      typeof matchedVariant?.stock === "number" && matchedVariant.stock >= 0
        ? matchedVariant.stock
        : null;

    const sizes = Array.isArray(product.sizes) ? product.sizes : [];
    const requestedSize = String(options.size || "").trim();
    const size =
      requestedSize || (sizes.includes("M") ? "M" : sizes[0] || "M");

    const quantityToAdd = Math.max(1, Math.trunc(Number(options.quantity) || 1));
    const unitPriceNpr = normalizeNprAmount(
      product.priceNpr ?? product.price ?? 0,
      0
    );
    const image =
      matchedVariant?.image ||
      product.image ||
      (Array.isArray(product.images) ? product.images[0] : "") ||
      "";

    const key = buildCartItemKey({ slug, productId, colorName, size });

    setItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.key === key);
      if (existingIndex === -1) {
        const clampedQty =
          maxStock !== null ? Math.min(quantityToAdd, maxStock) : quantityToAdd;
        if (clampedQty <= 0) return prev;

        return [
          ...prev,
          {
            key,
            productId,
            slug,
            title: product.title || product.name || "Untitled Product",
            colorName,
            size,
            unitPriceNpr,
            image,
            quantity: clampedQty,
            maxStock,
          },
        ];
      }

      const next = [...prev];
      const existing = next[existingIndex];
      const combined = existing.quantity + quantityToAdd;
      const limit = maxStock !== null ? maxStock : existing.maxStock;
      const clampedQty =
        typeof limit === "number" ? Math.min(combined, limit) : combined;

      next[existingIndex] = {
        ...existing,
        unitPriceNpr,
        image: image || existing.image,
        maxStock: limit,
        quantity: clampedQty,
      };
      return next;
    });

    if (options.openDrawer !== false) {
      setIsOpen(true);
    }
  }, []);

  const updateQuantity = useCallback((key, nextQuantity) => {
    const qty = Math.trunc(Number(nextQuantity) || 0);
    setItems((prev) => {
      if (qty <= 0) {
        return prev.filter((item) => item.key !== key);
      }
      return prev.map((item) => {
        if (item.key !== key) return item;
        const clamped =
          typeof item.maxStock === "number"
            ? Math.min(qty, item.maxStock)
            : qty;
        return { ...item, quantity: Math.max(1, clamped) };
      });
    });
  }, []);

  const removeItem = useCallback((key) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [items]
  );

  const subtotalNpr = useMemo(
    () =>
      items.reduce(
        (sum, item) =>
          sum + normalizeNprAmount(item.unitPriceNpr, 0) * Number(item.quantity || 0),
        0
      ),
    [items]
  );

  const getOrderPayloadItems = useCallback(
    () =>
      items.map((item) => ({
        productId: item.productId || undefined,
        slug: item.slug,
        colorName: item.colorName,
        size: item.size,
        quantity: item.quantity,
      })),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      itemCount,
      subtotalNpr,
      isOpen,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      toggleCart: () => setIsOpen((prev) => !prev),
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      getOrderPayloadItems,
      resolveDeliveryZone,
      computeShippingNpr,
    }),
    [
      items,
      itemCount,
      subtotalNpr,
      isOpen,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      getOrderPayloadItems,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return ctx;
}
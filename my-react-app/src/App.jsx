import "./styles/adminConsole.css";
import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";

import { CheckCircle2, MessageSquarePlus, X } from "lucide-react";

import Navbar from "./components/Navbar.jsx";
import Home from "./pages/Home.jsx";
import Collections from "./pages/Collections.jsx";
import ProductDetails from "./pages/ProductDetails.jsx";
import ProductQuickView from "./components/ProductQuickView.jsx";
import CartDrawer from "./components/CartDrawer.jsx";
import WishlistDrawer from "./components/WishlistDrawer.jsx";
import OrdersDrawer from "./components/OrdersDrawer.jsx";
import SearchOverlay from "./components/SearchOverlay.jsx";
import AuthModal from "./components/AuthModal.jsx";
import ResetPasswordModal from "./components/ResetPasswordModal.jsx";
import FeedbackForm from "./components/FeedbackForm.jsx";
import Footer from "./components/Footer.jsx";

import { useProducts } from "./hooks/useProduct.js";
import { useCart } from "./context/CartContext.jsx";
import { useWishlist } from "./hooks/useWishlist.js";
import { useAuth } from "./context/AuthContext.jsx";

import {
  apiRequest,
  getAuthToken,
  getOrCreateIdempotencyKey,
  clearIdempotencyKey,
} from "./utils/api.js";

const VALID_FILTERS = [
  "All",
  "Women",
  "Men",
  "Accessories",
  "Footwear",
  "Signature",
];

function normalizeFilterValue(candidate = "All") {
  if (!candidate) return "All";

  const trimmed = String(candidate).trim();
  if (trimmed.toLowerCase() === "heritage") return "Footwear";

  const matched = VALID_FILTERS.find(
    (filter) => filter.toLowerCase() === trimmed.toLowerCase()
  );

  return matched || trimmed || "All";
}

function parseHashRoute(hashStr = "") {
  let raw = hashStr.replace(/^#\/?/, "");

  try {
    raw = decodeURIComponent(raw);
  } catch {
    // Keep the original route if malformed encoding is supplied.
  }

  if (raw === "admin" || raw.startsWith("admin/")) {
    const subRoute = raw.slice("admin".length).replace(/^\/+/, "");
    const section = subRoute.split("/")[0] || "orders";

    return {
      view: "admin",
      adminSection: ["orders", "products"].includes(section)
        ? section
        : "orders",
      filter: "All",
      productId: null,
      scrollTop: true,
    };
  }

  if (!raw || raw === "home") {
    return {
      view: "home",
      filter: "All",
      productId: null,
      scrollTop: true,
    };
  }

  if (raw === "about" || raw === "contact") {
    return {
      view: "home",
      filter: "All",
      productId: null,
      sectionId: "maison-footer",
    };
  }

  if (raw.startsWith("piece/")) {
    const productId = raw.slice("piece/".length).trim();

    return {
      view: "product",
      filter: "All",
      productId,
      scrollTop: true,
    };
  }

  if (raw.startsWith("archive")) {
    const parts = raw.split("/");

    return {
      view: "collections",
      filter: normalizeFilterValue(parts[1] || "All"),
      productId: null,
      scrollTop: true,
    };
  }

  if (raw.startsWith("collections")) {
    const parts = raw.split("/");

    return {
      view: "home",
      filter: normalizeFilterValue(parts[1] || "All"),
      productId: null,
      sectionId: "home-collections",
    };
  }

  return {
    view: "home",
    filter: "All",
    productId: null,
    scrollTop: true,
  };
}

function setHashSafely(nextHash) {
  if (typeof window === "undefined") return;

  const formatted = nextHash.startsWith("#")
    ? nextHash
    : `#${nextHash}`;

  if (window.location.hash !== formatted) {
    window.history.replaceState(null, "", formatted);
  }
}

function sumVariantStock(product) {
  if (!Array.isArray(product?.variants)) return 0;
  return product.variants.reduce(
    (acc, v) => acc + (Number(v?.stock) || 0),
    0
  );
}

export default function App() {
  const initialState = useMemo(
    () =>
      typeof window === "undefined"
        ? {
            view: "home",
            adminSection: "orders",
            filter: "All",
            productId: null,
            scrollTop: true,
          }
        : parseHashRoute(window.location.hash || ""),
    []
  );

  const [activeView, setActiveView] = useState(initialState.view);
  const [adminSection, setAdminSection] = useState(
    initialState.adminSection || "orders"
  );
  const [activeFilter, setActiveFilter] = useState(initialState.filter);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const [toastMessage, setToastMessage] = useState(null);

  const [resetToken, setResetToken] = useState(() => {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams(window.location.search);
    return (params.get("resetToken") || "").trim();
  });

  const [pendingScroll, setPendingScroll] = useState(() => {
    if (initialState.sectionId) {
      return { id: initialState.sectionId, behavior: "auto" };
    }
    if (initialState.scrollTop) {
      return { topOnly: true, behavior: "auto" };
    }
    return null;
  });

  const [pendingCheckout, setPendingCheckout] = useState(null);

  const [authModal, setAuthModal] = useState({
    open: false,
    mode: "login",
    requireForOrder: false,
    requireForAdmin: false,
  });

  const [verifiedUser, setVerifiedUser] = useState(null);
  const [roleVerifying, setRoleVerifying] = useState(false);

  const [adminOrders, setAdminOrders] = useState([]);
  const [adminProducts, setAdminProducts] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState("");
  const [adminStatusFilter, setAdminStatusFilter] = useState("all");

  const [productDrafts, setProductDrafts] = useState({});

  const [newProductForm, setNewProductForm] = useState({
    title: "",
    slug: "",
    category: "Women",
    priceNpr: "6500",
    colorName: "Obsidian",
    variantStock: "10",
    imageUrl: "",
  });
  const [creatingProduct, setCreatingProduct] = useState(false);

  const {
    products,
    loading: productsLoading,
    source: productsSource,
    error: productsError,
  } = useProducts();

  const cart = useCart();
  const wishlist = useWishlist();
  const auth = useAuth();

  const prefersReducedMotion = useReducedMotion();

  const effectiveUser = verifiedUser ?? auth.user;
  const isAdmin = effectiveUser?.role === "admin";
  const isAdminPanelActive = activeView === "admin";

  const triggerToast = useCallback((message) => {
    setToastMessage(message);
  }, []);

  const handleCloseResetModal = useCallback(() => {
    setResetToken("");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("resetToken");
      window.history.replaceState({}, "", url.toString());
    }
    setAuthModal({
      open: true,
      mode: "login",
      requireForOrder: false,
      requireForAdmin: false,
    });
  }, []);

  const handleForgotPassword = useCallback(async (email) => {
    try {
      await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error?.message || "Could not send reset link.",
      };
    }
  }, []);

  const verifyRoleFromServer = useCallback(async () => {
    const token = getAuthToken();

    if (!auth.user && !token) {
      setVerifiedUser(null);
      return null;
    }

    setRoleVerifying(true);
    try {
      const res = await apiRequest("/auth/me");
      const freshUser = res?.user || res?.data?.user || null;
      if (freshUser) {
        setVerifiedUser(freshUser);
        return freshUser;
      }
      setVerifiedUser(auth.user || null);
      return auth.user || null;
    } catch {
      setVerifiedUser(auth.user || null);
      return auth.user || null;
    } finally {
      setRoleVerifying(false);
    }
  }, [auth.user]);

  useEffect(() => {
    if (!auth.user) {
      setVerifiedUser(null);
      return;
    }
    verifyRoleFromServer();
  }, [auth.user, verifyRoleFromServer]);

  useEffect(() => {
    if (isAdmin) {
      setIsWishlistOpen(false);
      setIsOrdersOpen(false);
    }
  }, [isAdmin]);

  const loadAdminData = useCallback(async () => {
    if (!effectiveUser || effectiveUser.role !== "admin") {
      return;
    }

    setAdminLoading(true);
    setAdminError("");

    try {
      const orderQuery =
        adminStatusFilter && adminStatusFilter !== "all"
          ? `?status=${encodeURIComponent(adminStatusFilter)}`
          : "";

      const [ordersRes, productsRes] = await Promise.all([
        apiRequest(`/admin/orders${orderQuery}`),
        apiRequest("/admin/products"),
      ]);

      const loadedOrders = Array.isArray(ordersRes?.orders)
        ? ordersRes.orders
        : [];
      const loadedProducts = Array.isArray(productsRes?.products)
        ? productsRes.products
        : [];

      setAdminOrders(loadedOrders);
      setAdminProducts(loadedProducts);

      const drafts = {};
      for (const p of loadedProducts) {
        const firstVariant = Array.isArray(p.variants) ? p.variants[0] : null;
        drafts[p._id] = {
          priceNpr: String(p.priceNpr ?? ""),
          stock: String(firstVariant?.stock ?? sumVariantStock(p)),
        };
      }
      setProductDrafts(drafts);
    } catch (error) {
      setAdminError(
        error?.message || "Failed to load admin console data."
      );
    } finally {
      setAdminLoading(false);
    }
  }, [effectiveUser, adminStatusFilter]);

  useEffect(() => {
    if (isAdminPanelActive && isAdmin) {
      loadAdminData();
    }
  }, [isAdminPanelActive, isAdmin, loadAdminData]);

  const adminKpis = useMemo(() => {
    const totalOrders = adminOrders.length;
    const pendingCod = adminOrders.filter(
      (o) =>
        o.paymentMethod === "cod" &&
        o.paymentStatus === "pending" &&
        o.status !== "cancelled"
    ).length;
    const valleyOrders = adminOrders.filter(
      (o) => o.deliveryZone === "kathmandu_valley"
    ).length;
    const outsideValleyOrders = adminOrders.filter(
      (o) => o.deliveryZone === "outside_valley"
    ).length;
    const lowStockProducts = adminProducts.filter(
      (p) => sumVariantStock(p) <= 3 || !p.inStock
    ).length;

    return {
      totalOrders,
      pendingCod,
      valleyOrders,
      outsideValleyOrders,
      lowStockProducts,
    };
  }, [adminOrders, adminProducts]);

  useEffect(() => {
    if (initialState.view !== "product") return;

    const requestedProduct = products.find(
      (product) =>
        String(product.id) === String(initialState.productId) ||
        String(product.slug) === String(initialState.productId) ||
        String(product.productId) === String(initialState.productId)
    );

    if (requestedProduct) {
      setSelectedProduct(requestedProduct);
      setActiveView("product");
      return;
    }

    if (!productsLoading) {
      setActiveView("home");
      setHashSafely("#home");
    }
  }, [initialState, products, productsLoading]);

  useEffect(() => {
    if (!toastMessage) return;

    const timer = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (isAdminPanelActive || !pendingScroll) return;

    if (pendingScroll.topOnly) {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion
          ? "auto"
          : pendingScroll.behavior || "smooth",
      });
      setPendingScroll(null);
      return;
    }

    if (activeView !== "home") return;

    let cancelled = false;
    let attempts = 0;
    const maxAttempts = 20;

    const tryScroll = () => {
      if (cancelled) return;

      const element = document.getElementById(pendingScroll.id);
      if (element) {
        const headerOffset = 76;
        const position =
          element.getBoundingClientRect().top + window.scrollY;

        window.scrollTo({
          top: Math.max(0, position - headerOffset),
          behavior: prefersReducedMotion
            ? "auto"
            : pendingScroll.behavior || "smooth",
        });

        setPendingScroll(null);
        return;
      }

      attempts += 1;
      if (attempts < maxAttempts) {
        requestAnimationFrame(tryScroll);
      } else {
        setPendingScroll(null);
      }
    };

    const rafId = requestAnimationFrame(tryScroll);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [activeView, isAdminPanelActive, pendingScroll, prefersReducedMotion]);

  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseHashRoute(window.location.hash || "");

      if (parsed.view === "admin") {
        setActiveView("admin");
        setAdminSection(parsed.adminSection || "orders");
        setIsCartOpen(false);
        setIsWishlistOpen(false);
        setIsOrdersOpen(false);
        setIsSearchOpen(false);
        setFeedbackOpen(false);
        return;
      }

      setActiveFilter(parsed.filter);

      if (parsed.view === "product") {
        const matchingProduct = products.find(
          (product) =>
            String(product.id) === String(parsed.productId) ||
            String(product.slug) === String(parsed.productId) ||
            String(product.productId) === String(parsed.productId)
        );

        if (matchingProduct) {
          setSelectedProduct(matchingProduct);
          setActiveView("product");
          setPendingScroll({ topOnly: true, behavior: "smooth" });
        }
        return;
      }

      if (parsed.view === "collections") {
        setActiveView("collections");
        setPendingScroll({ topOnly: true, behavior: "smooth" });
        return;
      }

      setActiveView("home");
      if (parsed.sectionId) {
        setPendingScroll({ id: parsed.sectionId, behavior: "smooth" });
      } else {
        setPendingScroll({ topOnly: true, behavior: "smooth" });
      }
    };

    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [products]);

  const handleOpenAdmin = useCallback(
    async (section = "orders") => {
      const targetSection = ["orders", "products"].includes(section)
        ? section
        : "orders";

      setAdminSection(targetSection);
      setActiveView("admin");
      setHashSafely(`#admin/${targetSection}`);
      setIsCartOpen(false);
      setIsWishlistOpen(false);
      setIsOrdersOpen(false);
      setIsSearchOpen(false);
      setFeedbackOpen(false);

      const freshUser = await verifyRoleFromServer();
      if (!freshUser || freshUser.role !== "admin") {
        setPendingCheckout(null);
        setAuthModal({
          open: true,
          mode: "login",
          requireForOrder: false,
          requireForAdmin: true,
        });
      }
    },
    [verifyRoleFromServer]
  );

  const handleFilterChange = useCallback((nextFilter) => {
    const normalized = normalizeFilterValue(nextFilter);
    setActiveFilter(normalized);
    setHashSafely(`#collections/${normalized}`);
  }, []);

  const handleNavigate = useCallback(
    (nextView, payload = {}) => {
      if (nextView === "admin") {
        handleOpenAdmin(payload?.section || "orders");
        return;
      }

      if (nextView === "archive") {
        const normalized = normalizeFilterValue(payload?.filter || "All");
        setActiveView("collections");
        setActiveFilter(normalized);
        setHashSafely(`#archive/${normalized}`);
        setPendingScroll({ topOnly: true, behavior: "smooth" });
        return;
      }

      if (
        nextView === "collections" ||
        nextView === "men" ||
        nextView === "women"
      ) {
        const rawFilter =
          nextView === "men"
            ? "Men"
            : nextView === "women"
              ? "Women"
              : payload?.filter || "All";

        const normalized = normalizeFilterValue(rawFilter);
        setActiveFilter(normalized);
        setActiveView("home");
        setHashSafely(`#collections/${normalized}`);
        setPendingScroll({ id: "home-collections", behavior: "smooth" });
        return;
      }

      if (nextView === "home") {
        setActiveView("home");
        setHashSafely("#home");

        if (payload?.scrollTarget || payload?.sectionId) {
          setPendingScroll({
            id: payload.scrollTarget || payload.sectionId,
            behavior: "smooth",
          });
        } else {
          setPendingScroll({ topOnly: true, behavior: "smooth" });
        }
        return;
      }

      if (nextView === "about" || nextView === "contact") {
        setActiveView("home");
        setHashSafely(nextView === "contact" ? "#contact" : "#about");
        setPendingScroll({ id: "maison-footer", behavior: "smooth" });
      }
    },
    [handleOpenAdmin]
  );

  const handleNavigateCollections = useCallback(
    (filter = "All") => {
      handleNavigate("archive", { filter: filter || "All" });
    },
    [handleNavigate]
  );

  const handleOpenProduct = useCallback((product) => {
    if (!product) return;

    setSelectedProduct(product);
    setActiveView("product");

    const productIdentifier = product.slug || product.id;
    setHashSafely(`#piece/${encodeURIComponent(String(productIdentifier))}`);
    setPendingScroll({ topOnly: true, behavior: "smooth" });
  }, []);

  const handleAddToBag = useCallback(
    (product, options = {}) => {
      if (!product) return;
      cart.addItem(product, options);
      triggerToast(
        `Added "${product.name || product.title}" to your Sisterhood Bag`
      );
    },
    [cart, triggerToast]
  );

  const handleToggleWishlist = useCallback(
    (product) => {
      if (!product) return;
      const alreadySaved = wishlist.isWishlisted(product.id);
      wishlist.toggleWishlist(product.id);
      triggerToast(
        alreadySaved
          ? `Removed "${product.name}" from Wishlist`
          : `Saved "${product.name}" to Wishlist`
      );
    },
    [wishlist, triggerToast]
  );

  const handleUpdateOrderStatus = useCallback(
    async (orderId, nextStatus) => {
      try {
        await apiRequest(`/admin/orders/${orderId}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: nextStatus }),
        });
        triggerToast(`Order updated to ${nextStatus}`);
        await loadAdminData();
      } catch (error) {
        triggerToast(error?.message || "Failed to update order status.");
      }
    },
    [loadAdminData, triggerToast]
  );

  const handleSaveProductInline = useCallback(
    async (product) => {
      const draft = productDrafts[product._id];
      if (!draft) return;

      const nextPrice = Math.round(Number(draft.priceNpr));
      const nextStock = Math.max(0, Math.floor(Number(draft.stock) || 0));

      if (!Number.isFinite(nextPrice) || nextPrice < 100) {
        triggerToast("Enter a valid NPR price of at least Rs. 100.");
        return;
      }

      const fallbackImg =
        product.variants?.[0]?.image || product.images?.[0] || "";
      const updatedVariants =
        Array.isArray(product.variants) && product.variants.length > 0
          ? product.variants.map((v, idx) =>
              idx === 0 ? { ...v, stock: nextStock } : v
            )
          : [{ colorName: "Standard", hex: "#d7ae68", stock: nextStock, image: fallbackImg }];

      try {
        await apiRequest(`/admin/products/${product._id}`, {
          method: "PATCH",
          body: JSON.stringify({
            priceNpr: nextPrice,
            variants: updatedVariants,
            inStock: nextStock > 0,
          }),
        });
        triggerToast(`Updated ${product.title} (NPR ${nextPrice})`);
        await loadAdminData();
      } catch (error) {
        triggerToast(error?.message || "Failed to update product.");
      }
    },
    [productDrafts, loadAdminData, triggerToast]
  );

  const handleCreateProduct = useCallback(
    async (e) => {
      e.preventDefault();
      const priceNpr = Math.round(Number(newProductForm.priceNpr));
      const stock = Math.max(
        0,
        Math.floor(Number(newProductForm.variantStock) || 0)
      );
      const cleanTitle = newProductForm.title.trim();
      const cleanSlug =
        newProductForm.slug.trim().toLowerCase() ||
        cleanTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");

      if (!cleanTitle || !cleanSlug || !Number.isFinite(priceNpr) || priceNpr < 100) {
        triggerToast("Title, slug, and NPR price (minimum 100) are required.");
        return;
      }

      const img = newProductForm.imageUrl.trim();
      setCreatingProduct(true);
      try {
        await apiRequest("/admin/products", {
          method: "POST",
          body: JSON.stringify({
            title: cleanTitle,
            slug: cleanSlug,
            category: newProductForm.category,
            priceNpr,
            inStock: stock > 0,
            images: img ? [img] : [],
            variants: [
              {
                colorName: newProductForm.colorName.trim() || "Standard",
                hex: "#d7ae68",
                stock,
                image: img,
              },
            ],
          }),
        });
        triggerToast(`Created ${cleanTitle}`);
        setNewProductForm({
          title: "",
          slug: "",
          category: "Women",
          priceNpr: "6500",
          colorName: "Obsidian",
          variantStock: "10",
          imageUrl: "",
        });
        await loadAdminData();
      } catch (error) {
        triggerToast(error?.message || "Failed to create product.");
      } finally {
        setCreatingProduct(false);
      }
    },
    [newProductForm, loadAdminData, triggerToast]
  );

  const finalizeOrder = useCallback(
    async (draftOrder) => {
      if (!draftOrder || cart.items.length === 0) return;

      const requestedMethod = draftOrder.paymentMethod || "cod";
      if (requestedMethod !== "cod") {
        triggerToast(
          "Only Cash on Delivery (COD) is supported right now."
        );
        return;
      }

      try {
        const idempotencyKey = getOrCreateIdempotencyKey("checkout");
        const payload = {
          items: cart.getOrderPayloadItems(),
          deliveryZone:
            draftOrder.deliveryZone ||
            (draftOrder.zone === "outside"
              ? "outside_valley"
              : "kathmandu_valley"),
          paymentMethod: "cod",
          idempotencyKey,
          shippingAddress: {
            fullName: draftOrder.customerName,
            phone: draftOrder.phone,
            district: draftOrder.district || "",
            city: draftOrder.district || draftOrder.city || "Kathmandu",
            addressLine: draftOrder.address,
          },
        };

        const response = await apiRequest("/orders", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        const orderNumber = response?.order?.orderNumber || "SH-CONFIRMED";
        clearIdempotencyKey("checkout");
        setPendingCheckout(null);
        cart.clearCart();
        setIsCartOpen(false);
        triggerToast(`Sisterhood Atelier Order ${orderNumber} placed`);
      } catch (error) {
        triggerToast(error?.message || "Could not complete your order.");
      }
    },
    [cart, triggerToast]
  );

  const handleRequireAuthForOrder = useCallback((draftOrder) => {
    setPendingCheckout(draftOrder);
    setAuthModal({
      open: true,
      mode: "login",
      requireForOrder: true,
      requireForAdmin: false,
    });
  }, []);

  const handleAuthSuccess = useCallback(
    async (mode, payload) => {
      try {
        const user =
          mode === "register"
            ? await auth.register(payload)
            : await auth.login(
                payload?.email,
                payload?.password
              );

        const freshUser = (await verifyRoleFromServer()) || user;
        const requireForAdmin = authModal.requireForAdmin;

        setAuthModal({
          open: false,
          mode: "login",
          requireForOrder: false,
          requireForAdmin: false,
        });

        if (requireForAdmin && freshUser?.role !== "admin") {
          setActiveView("home");
          setHashSafely("#home");
          triggerToast("This account does not have admin privileges.");
          return { ok: true, user: freshUser };
        }

        if (pendingCheckout) {
          await finalizeOrder(pendingCheckout);
        } else if (requireForAdmin && freshUser?.role === "admin") {
          setActiveView("admin");
          setHashSafely(`#admin/${adminSection}`);
          triggerToast("Signed in to Sisterhood Admin Console");
        } else {
          triggerToast(`Welcome, ${freshUser?.name || "Member"}`);
        }

        return { ok: true, user: freshUser };
      } catch (error) {
        return {
          ok: false,
          error: error?.message || "Authentication failed.",
        };
      }
    },
    [
      auth,
      authModal.requireForAdmin,
      verifyRoleFromServer,
      pendingCheckout,
      finalizeOrder,
      adminSection,
      triggerToast,
    ]
  );

  const relatedProducts = useMemo(() => {
    if (!selectedProduct) return [];

    return products
      .filter(
        (product) =>
          String(product.id) !== String(selectedProduct.id) &&
          (product.gender === selectedProduct.gender ||
            product.category === selectedProduct.category)
      )
      .slice(0, 4);
  }, [products, selectedProduct]);

  if (isAdminPanelActive) {
    return (
      <div className="admin-shell">
        <header className="admin-topbar">
          <div>
            <strong>Sisterhood Admin Console</strong>
            <span> · {effectiveUser?.email || "Restricted"}</span>
            <span>
              {" "}
              [Role: {roleVerifying ? "verifying..." : effectiveUser?.role || "guest"}]
            </span>
          </div>

          <div className="admin-topbar-actions">
            <button type="button" onClick={() => handleOpenAdmin("orders")}>
              Orders
            </button>
            <button type="button" onClick={() => handleOpenAdmin("products")}>
              Products
            </button>
            <button type="button" onClick={() => handleNavigate("home")}>
              Customer Storefront
            </button>
            {effectiveUser && (
              <button
                type="button"
                onClick={() => {
                  auth.logout();
                  setVerifiedUser(null);
                  setAdminOrders([]);
                  setAdminProducts([]);
                  setActiveView("home");
                  setHashSafely("#home");
                  triggerToast("Logged out");
                }}
              >
                Logout
              </button>
            )}
          </div>
        </header>

        <main className="admin-main">
          {!effectiveUser ? (
            <div className="admin-guard">
              <p>Admin sign-in is required to view this panel.</p>
              <button
                type="button"
                onClick={() =>
                  setAuthModal({
                    open: true,
                    mode: "login",
                    requireForOrder: false,
                    requireForAdmin: true,
                  })
                }
              >
                Sign In as Admin
              </button>
            </div>
          ) : !isAdmin ? (
            <div className="admin-guard">
              <p>
                403 — Current role is "{effectiveUser.role}". Admin privileges
                are required.
              </p>
              <button type="button" onClick={() => handleNavigate("home")}>
                Return to Customer Storefront
              </button>
            </div>
          ) : adminLoading ? (
            <div role="status">Loading admin console...</div>
          ) : adminError ? (
            <div role="alert">{adminError}</div>
          ) : (
            <>
              <div className="admin-kpis">
                <div>Orders: {adminKpis.totalOrders}</div>
                <div>Pending COD: {adminKpis.pendingCod}</div>
                <div>Valley: {adminKpis.valleyOrders}</div>
                <div>Outside Valley: {adminKpis.outsideValleyOrders}</div>
                <div>Low/Out Stock: {adminKpis.lowStockProducts}</div>
              </div>

              {adminSection === "products" ? (
                <section>
                  <h2>Create Product</h2>
                  <form onSubmit={handleCreateProduct} className="admin-create-form">
                    <input
                      type="text"
                      placeholder="Title"
                      value={newProductForm.title}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          title: e.target.value,
                        }))
                      }
                      required
                    />
                    <input
                      type="text"
                      placeholder="Slug (optional)"
                      value={newProductForm.slug}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          slug: e.target.value,
                        }))
                      }
                    />
                    <select
                      value={newProductForm.category}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          category: e.target.value,
                        }))
                      }
                    >
                      <option value="Women">Women</option>
                      <option value="Men">Men</option>
                      <option value="Accessories">Accessories</option>
                      <option value="Footwear">Footwear</option>
                    </select>
                    <input
                      type="number"
                      min="100"
                      placeholder="Price NPR"
                      value={newProductForm.priceNpr}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          priceNpr: e.target.value,
                        }))
                      }
                      required
                    />
                    <input
                      type="text"
                      placeholder="Color variant"
                      value={newProductForm.colorName}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          colorName: e.target.value,
                        }))
                      }
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Variant stock"
                      value={newProductForm.variantStock}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          variantStock: e.target.value,
                        }))
                      }
                    />
                    <input
                      type="url"
                      placeholder="Image URL (optional)"
                      value={newProductForm.imageUrl}
                      onChange={(e) =>
                        setNewProductForm((prev) => ({
                          ...prev,
                          imageUrl: e.target.value,
                        }))
                      }
                    />
                    <button type="submit" disabled={creatingProduct}>
                      {creatingProduct ? "Creating..." : "Create Product"}
                    </button>
                  </form>

                  <h2>Products ({adminProducts.length})</h2>
                  <ul>
                    {adminProducts.map((p) => {
                      const draft = productDrafts[p._id] || {
                        priceNpr: String(p.priceNpr ?? ""),
                        stock: String(sumVariantStock(p)),
                      };
                      return (
                        <li key={p._id || p.slug}>
                          <span>
                            <strong>{p.title}</strong> ({p.slug}) · Total Stock:{" "}
                            {sumVariantStock(p)}
                          </span>
                          <input
                            type="number"
                            min="100"
                            value={draft.priceNpr}
                            onChange={(e) =>
                              setProductDrafts((prev) => ({
                                ...prev,
                                [p._id]: {
                                  ...draft,
                                  priceNpr: e.target.value,
                                },
                              }))
                            }
                            aria-label={`Price NPR for ${p.title}`}
                          />
                          <input
                            type="number"
                            min="0"
                            value={draft.stock}
                            onChange={(e) =>
                              setProductDrafts((prev) => ({
                                ...prev,
                                [p._id]: {
                                  ...draft,
                                  stock: e.target.value,
                                },
                              }))
                            }
                            aria-label={`Stock for ${p.title}`}
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveProductInline(p)}
                          >
                            Save
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ) : (
                <section>
                  <div>
                    <h2>Orders ({adminOrders.length})</h2>
                    <select
                      value={adminStatusFilter}
                      onChange={(e) => setAdminStatusFilter(e.target.value)}
                    >
                      <option value="all">All statuses</option>
                      <option value="placed">Placed</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="dispatched">Dispatched</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  <ul>
                    {adminOrders.map((o) => (
                      <li key={o._id}>
                        <span>
                          {o.orderNumber} · {o.status} · {o.paymentMethod} (
                          {o.paymentStatus}) · NPR {o.totalNpr} ·{" "}
                          {o.deliveryZone}
                        </span>
                        <select
                          value={o.status}
                          onChange={(e) =>
                            handleUpdateOrderStatus(o._id, e.target.value)
                          }
                        >
                          <option value="placed">placed</option>
                          <option value="confirmed">confirmed</option>
                          <option value="dispatched">dispatched</option>
                          <option value="delivered">delivered</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </main>

        <AuthModal
          isOpen={authModal.open}
          initialMode={authModal.mode}
          requireForOrder={false}
          requireForAdmin={authModal.requireForAdmin}
          prefillName=""
          prefillPhone=""
          onClose={() =>
            setAuthModal({
              open: false,
              mode: "login",
              requireForOrder: false,
              requireForAdmin: false,
            })
          }
          onSuccess={handleAuthSuccess}
          onForgotPassword={handleForgotPassword}
          onToast={triggerToast}
        />

        <ResetPasswordModal
          token={resetToken}
          onClose={handleCloseResetModal}
          onToast={triggerToast}
        />

        <AnimatePresence>
          {toastMessage && (
            <motion.div
              role="status"
              aria-live="polite"
              className="maison-toast"
              initial={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }
              }
              animate={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
              }
              exit={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }
              }
              transition={{
                duration: prefersReducedMotion ? 0.12 : 0.22,
              }}
            >
              <CheckCircle2 size={16} className="toast-icon" aria-hidden="true" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenWishlist={() => {
          if (!isAdmin) setIsWishlistOpen(true);
        }}
        onOpenOrders={() => {
          if (!isAdmin) setIsOrdersOpen(true);
        }}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAuth={(mode = "login") => {
          setPendingCheckout(null);
          setAuthModal({
            open: true,
            mode,
            requireForOrder: false,
            requireForAdmin: false,
          });
        }}
        onLogout={() => {
          auth.logout();
          setVerifiedUser(null);
          setIsOrdersOpen(false);
          setIsWishlistOpen(false);
          triggerToast("Logged out of Sisterhood Atelier");
        }}
        user={effectiveUser}
        cartCount={cart.itemCount}
        wishlistCount={wishlist.wishlistCount}
      />

      <main className="app-main">
        <AnimatePresence mode="wait">
          {activeView === "home" && (
            <motion.div
              key="view-home"
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0.12 : 0.3,
              }}
            >
              <Home
                products={products}
                activeFilter={activeFilter}
                onFilterChange={handleFilterChange}
                onOpenProduct={handleOpenProduct}
                onQuickView={setQuickViewProduct}
                onAddToBag={handleAddToBag}
                onToggleWishlist={handleToggleWishlist}
                isWishlisted={wishlist.isWishlisted}
                onNavigateCollections={handleNavigateCollections}
                onNavigate={handleNavigate}
              />
            </motion.div>
          )}

          {activeView === "collections" && (
            <motion.div
              key="view-collections"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0.12 : 0.3,
              }}
            >
              <Collections
                products={products}
                initialFilter={activeFilter}
                onOpenProduct={handleOpenProduct}
                onQuickView={setQuickViewProduct}
                onAddToBag={handleAddToBag}
                onToggleWishlist={handleToggleWishlist}
                isWishlisted={wishlist.isWishlisted}
              />
            </motion.div>
          )}

          {activeView === "product" && selectedProduct && (
            <motion.div
              key={`view-product-${selectedProduct.id}`}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0.12 : 0.3,
              }}
            >
              <ProductDetails
                product={selectedProduct}
                relatedProducts={relatedProducts}
                onBack={() =>
                  handleNavigate("collections", { filter: activeFilter })
                }
                onOpenProduct={handleOpenProduct}
                onQuickView={setQuickViewProduct}
                onAddToBag={handleAddToBag}
                onToggleWishlist={handleToggleWishlist}
                isWishlisted={wishlist.isWishlisted(selectedProduct.id)}
                isProductWishlisted={wishlist.isWishlisted}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {productsLoading && (
          <div className="products-loading" role="status" aria-live="polite">
            Loading collection...
          </div>
        )}

        {!productsLoading &&
          products.length === 0 &&
          activeView !== "product" && (
            <div className="products-empty" role="status">
              No products are currently available.
            </div>
          )}

        {productsError && productsSource === "local" && (
          <div className="products-api-warning" role="status">
            Showing locally available products because the product server is
            currently unavailable.
          </div>
        )}
      </main>

      <Footer
        onNavigate={handleNavigate}
        onNavigateCollections={handleNavigateCollections}
        onShowToast={triggerToast}
        onOpenFeedback={() => setFeedbackOpen(true)}
      />

      {!feedbackOpen && (
        <motion.button
          type="button"
          onClick={() => setFeedbackOpen(true)}
          aria-label="Open feedback form"
          title="Feedback"
          initial={prefersReducedMotion ? false : { scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={prefersReducedMotion ? undefined : { scale: 1.08 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
          style={{
            position: "fixed",
            left: "20px",
            bottom: "20px",
            zIndex: 9990,
            width: "52px",
            height: "52px",
            borderRadius: "9999px",
            backgroundColor: "#14110f",
            color: "#d7ae68",
            border: "1px solid rgba(215, 174, 104, 0.7)",
            boxShadow: "0 12px 28px rgba(0, 0, 0, 0.45)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "2px",
            cursor: "pointer",
          }}
        >
          <MessageSquarePlus size={16} aria-hidden="true" />
          <span
            style={{
              fontSize: "8px",
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              lineHeight: 1,
            }}
          >
            Feedback
          </span>
        </motion.button>
      )}

      <ProductQuickView
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToBag={handleAddToBag}
        onToggleWishlist={handleToggleWishlist}
        isWishlisted={
          quickViewProduct ? wishlist.isWishlisted(quickViewProduct.id) : false
        }
        onViewFullDetails={(product) => {
          setQuickViewProduct(null);
          handleOpenProduct(product);
        }}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart.items}
        subtotal={cart.subtotalNpr}
        user={effectiveUser}
        onRequireAuth={handleRequireAuthForOrder}
        onUpdateQuantity={cart.updateQuantity}
        onRemoveItem={cart.removeItem}
        onClearCart={cart.clearCart}
        onOrderConfirmed={(orderNumber) => {
          clearIdempotencyKey("checkout");
          triggerToast(`Sisterhood Atelier Order ${orderNumber} placed`);
        }}
      />

      {!isAdmin && (
        <WishlistDrawer
          isOpen={isWishlistOpen}
          onClose={() => setIsWishlistOpen(false)}
          wishlistIds={wishlist.wishlistIds}
          products={products}
          onRemove={wishlist.removeFromWishlist}
          onMoveToBag={(product) => {
            handleAddToBag(product);
            setIsWishlistOpen(false);
            setIsCartOpen(true);
          }}
          onOpenProduct={(product) => {
            setIsWishlistOpen(false);
            handleOpenProduct(product);
          }}
        />
      )}

      {!isAdmin && (
        <OrdersDrawer
          open={isOrdersOpen}
          onClose={() => setIsOrdersOpen(false)}
          user={effectiveUser}
        />
      )}

      <SearchOverlay
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        products={products}
        onSelectProduct={(product) => {
          setIsSearchOpen(false);
          handleOpenProduct(product);
        }}
        onAddToBag={handleAddToBag}
      />

      <AuthModal
        isOpen={authModal.open}
        initialMode={authModal.mode}
        requireForOrder={authModal.requireForOrder}
        requireForAdmin={authModal.requireForAdmin}
        prefillName={pendingCheckout?.customerName || ""}
        prefillPhone={pendingCheckout?.phone || ""}
        onClose={() => {
          setPendingCheckout(null);
          setAuthModal({
            open: false,
            mode: "login",
            requireForOrder: false,
            requireForAdmin: false,
          });
        }}
        onSuccess={handleAuthSuccess}
        onForgotPassword={handleForgotPassword}
        onToast={triggerToast}
      />

      <ResetPasswordModal
        token={resetToken}
        onClose={handleCloseResetModal}
        onToast={triggerToast}
      />

      <AnimatePresence>
        {feedbackOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Send Feedback"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.12 : 0.18 }}
            onClick={() => setFeedbackOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 9999,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "flex-start",
              padding: "20px",
              backgroundColor: "rgba(0, 0, 0, 0.65)",
            }}
          >
            <motion.div
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, scale: 0.55, y: 24, x: -12 }
              }
              animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, scale: 0.7, y: 18, x: -8 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0.12 }
                  : { type: "spring", stiffness: 420, damping: 26 }
              }
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: "420px",
                maxHeight: "85vh",
                overflowY: "auto",
                borderRadius: "14px",
                backgroundColor: "#14110f",
                color: "#f5efe6",
                border: "1px solid rgba(215, 174, 104, 0.4)",
                padding: "22px",
                boxShadow: "0 24px 60px rgba(0, 0, 0, 0.65)",
                transformOrigin: "bottom left",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "14px",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "11px",
                      textTransform: "uppercase",
                      letterSpacing: "0.16em",
                      color: "#d7ae68",
                    }}
                  >
                    Sisterhood Atelier
                  </div>
                  <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 500 }}>
                    Share Feedback
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(false)}
                  aria-label="Close feedback modal"
                  style={{
                    padding: "6px",
                    borderRadius: "8px",
                    background: "transparent",
                    color: "rgba(245, 239, 230, 0.75)",
                    border: "1px solid rgba(245, 239, 230, 0.15)",
                    cursor: "pointer",
                  }}
                >
                  <X size={16} />
                </button>
              </div>

              <FeedbackForm
                onSubmitted={(msg) => {
                  triggerToast(msg || "Thank you! Your feedback has been sent.");
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            aria-live="polite"
            className="maison-toast"
            initial={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }
            }
            animate={
              prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
            }
            exit={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }
            }
            transition={{
              duration: prefersReducedMotion ? 0.12 : 0.22,
            }}
          >
            <CheckCircle2 size={16} className="toast-icon" aria-hidden="true" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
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

import { CheckCircle2 } from "lucide-react";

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
import Footer from "./components/Footer.jsx";

import { useProducts } from "./hooks/useProduct.js";
import { useCart } from "./hooks/useCart.js";
import { useWishlist } from "./hooks/useWishlist.js";
import { useAuth } from "./hooks/useAuth.js";

import { apiRequest } from "./utils/api.js";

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

  const matched = VALID_FILTERS.find(
    (filter) =>
      filter.toLowerCase() ===
      String(candidate).trim().toLowerCase()
  );

  return matched || String(candidate).trim() || "All";
}

function isAdminHashRoute(hashStr = "") {
  const normalized = hashStr
    .replace(/^#\/?/, "")
    .trim()
    .toLowerCase();

  return normalized === "admin" || normalized.startsWith("admin/");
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

  const [activeView, setActiveView] = useState(
    initialState.view
  );

  const [adminSection, setAdminSection] = useState(
    initialState.adminSection || "orders"
  );

  const [activeFilter, setActiveFilter] = useState(
    initialState.filter
  );

  const [selectedProduct, setSelectedProduct] = useState(null);

  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const [toastMessage, setToastMessage] = useState(null);

  const [pendingScroll, setPendingScroll] = useState(() => {
    if (initialState.sectionId) {
      return {
        id: initialState.sectionId,
        behavior: "auto",
      };
    }

    if (initialState.scrollTop) {
      return {
        topOnly: true,
        behavior: "auto",
      };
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

  // Admin panel state (isolated from storefront).
  const [adminOrders, setAdminOrders] = useState([]);
  const [adminProducts, setAdminProducts] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState("");
  const [adminStatusFilter, setAdminStatusFilter] = useState("all");

  // Load products from the backend.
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

  const isAdmin = auth.user?.role === "admin";
  const isAdminPanelActive = activeView === "admin";

  const triggerToast = useCallback((message) => {
    setToastMessage(message);
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!auth.user || auth.user.role !== "admin") {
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

      setAdminOrders(
        Array.isArray(ordersRes?.orders) ? ordersRes.orders : []
      );
      setAdminProducts(
        Array.isArray(productsRes?.products)
          ? productsRes.products
          : []
      );
    } catch (error) {
      setAdminError(
        error?.message || "Failed to load admin console data."
      );
    } finally {
      setAdminLoading(false);
    }
  }, [auth.user, adminStatusFilter]);

  useEffect(() => {
    if (isAdminPanelActive && isAdmin) {
      loadAdminData();
    }
  }, [isAdminPanelActive, isAdmin, loadAdminData]);

  // Resolve the initially requested product after products load.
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
  }, [
    initialState,
    products,
    productsLoading,
  ]);

  useEffect(() => {
    if (!toastMessage) return;

    const timer = setTimeout(
      () => setToastMessage(null),
      3200
    );

    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Handle page scrolling (disabled inside admin console).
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

      const element = document.getElementById(
        pendingScroll.id
      );

      if (element) {
        const headerOffset = 76;

        const position =
          element.getBoundingClientRect().top +
          window.scrollY;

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
  }, [
    activeView,
    isAdminPanelActive,
    pendingScroll,
    prefersReducedMotion,
  ]);

  // Browser back/forward navigation.
  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseHashRoute(
        window.location.hash || ""
      );

      if (parsed.view === "admin") {
        setActiveView("admin");
        setAdminSection(parsed.adminSection || "orders");
        setIsCartOpen(false);
        setIsWishlistOpen(false);
        setIsOrdersOpen(false);
        setIsSearchOpen(false);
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
          setPendingScroll({
            topOnly: true,
            behavior: "smooth",
          });
        }

        return;
      }

      if (parsed.view === "collections") {
        setActiveView("collections");

        setPendingScroll({
          topOnly: true,
          behavior: "smooth",
        });

        return;
      }

      setActiveView("home");

      if (parsed.sectionId) {
        setPendingScroll({
          id: parsed.sectionId,
          behavior: "smooth",
        });
      } else {
        setPendingScroll({
          topOnly: true,
          behavior: "smooth",
        });
      }
    };

    window.addEventListener(
      "hashchange",
      handleHashChange
    );

    return () =>
      window.removeEventListener(
        "hashchange",
        handleHashChange
      );
  }, [products]);

  const handleOpenAdmin = useCallback(
    (section = "orders") => {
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

      if (!auth.user || auth.user.role !== "admin") {
        setPendingCheckout(null);
        setAuthModal({
          open: true,
          mode: "login",
          requireForOrder: false,
          requireForAdmin: true,
        });
      }
    },
    [auth.user]
  );

  const handleFilterChange = useCallback(
    (nextFilter) => {
      const normalized = normalizeFilterValue(nextFilter);

      setActiveFilter(normalized);

      setHashSafely(`#collections/${normalized}`);
    },
    []
  );

  const handleNavigate = useCallback(
    (nextView, payload = {}) => {
      if (nextView === "admin") {
        handleOpenAdmin(payload?.section || "orders");
        return;
      }

      if (nextView === "archive") {
        const normalized = normalizeFilterValue(
          payload?.filter || "All"
        );

        setActiveView("collections");
        setActiveFilter(normalized);

        setHashSafely(`#archive/${normalized}`);

        setPendingScroll({
          topOnly: true,
          behavior: "smooth",
        });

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

        setPendingScroll({
          id: "home-collections",
          behavior: "smooth",
        });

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
          setPendingScroll({
            topOnly: true,
            behavior: "smooth",
          });
        }

        return;
      }

      if (
        nextView === "about" ||
        nextView === "contact"
      ) {
        setActiveView("home");

        setHashSafely(
          nextView === "contact" ? "#contact" : "#about"
        );

        setPendingScroll({
          id: "maison-footer",
          behavior: "smooth",
        });
      }
    },
    [handleOpenAdmin]
  );

  const handleNavigateCollections = useCallback(
    (filter = "All") => {
      handleNavigate("archive", {
        filter: filter || "All",
      });
    },
    [handleNavigate]
  );

  const handleOpenProduct = useCallback(
    (product) => {
      if (!product) return;

      setSelectedProduct(product);
      setActiveView("product");

      const productIdentifier =
        product.slug || product.id;

      setHashSafely(
        `#piece/${encodeURIComponent(
          String(productIdentifier)
        )}`
      );

      setPendingScroll({
        topOnly: true,
        behavior: "smooth",
      });
    },
    []
  );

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

      const alreadySaved = wishlist.isWishlisted(
        product.id
      );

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
        triggerToast(
          error?.message || "Failed to update order status."
        );
      }
    },
    [loadAdminData, triggerToast]
  );

  const handleUpdateProductStockOrPrice = useCallback(
    async (productId, updates) => {
      try {
        await apiRequest(`/admin/products/${productId}`, {
          method: "PATCH",
          body: JSON.stringify(updates),
        });
        triggerToast("Product updated");
        await loadAdminData();
      } catch (error) {
        triggerToast(
          error?.message || "Failed to update product."
        );
      }
    },
    [loadAdminData, triggerToast]
  );

  // Submit orders to the backend.
  const finalizeOrder = useCallback(
    async (draftOrder) => {
      if (!draftOrder || cart.items.length === 0) {
        return;
      }

      try {
        const payload = {
          items: cart.items.map((item) => ({
            productId:
              item.productId ||
              item._id ||
              undefined,

            slug: item.slug || item.id,

            title: item.name || item.title,

            colorName:
              item.shade ||
              item.color ||
              item.colorName ||
              "",

            size: item.size || "M",

            quantity: Math.max(
              1,
              Number(item.quantity) || 1
            ),
          })),

          deliveryZone:
            draftOrder.deliveryZone ||
            (draftOrder.zone === "outside"
              ? "outside_valley"
              : "kathmandu_valley"),

          paymentMethod:
            draftOrder.paymentMethod || "cod",

          shippingAddress: {
            fullName: draftOrder.customerName,
            phone: draftOrder.phone,
            city: draftOrder.district,
            addressLine: draftOrder.address,
          },
        };

        const response = await apiRequest(
          "/orders",
          {
            method: "POST",
            body: JSON.stringify(payload),
          }
        );

        const orderNumber =
          response?.order?.orderNumber ||
          "SH-CONFIRMED";

        setPendingCheckout(null);

        cart.clearCart();

        setIsCartOpen(false);

        triggerToast(
          `Sisterhood Atelier Order ${orderNumber} placed`
        );
      } catch (error) {
        triggerToast(
          error?.message ||
          "Could not complete your order."
        );
      }
    },
    [cart, triggerToast]
  );

  const handleRequireAuthForOrder = useCallback(
    (draftOrder) => {
      setPendingCheckout(draftOrder);

      setAuthModal({
        open: true,
        mode: "login",
        requireForOrder: true,
        requireForAdmin: false,
      });
    },
    []
  );

  const handleAuthSuccess = useCallback(
    async (mode, payload) => {
      try {
        const user =
          mode === "register"
            ? await auth.register(payload)
            : await auth.login(payload);

        const requireForAdmin = authModal.requireForAdmin;

        setAuthModal({
          open: false,
          mode: "login",
          requireForOrder: false,
          requireForAdmin: false,
        });

        if (requireForAdmin && user?.role !== "admin") {
          setActiveView("home");
          setHashSafely("#home");
          triggerToast(
            "This account does not have admin privileges."
          );
          return { ok: true, user };
        }

        if (pendingCheckout) {
          await finalizeOrder(pendingCheckout);
        } else if (requireForAdmin && user?.role === "admin") {
          setActiveView("admin");
          setHashSafely(`#admin/${adminSection}`);
          triggerToast("Signed in to Sisterhood Admin Console");
        } else {
          triggerToast(
            `Welcome, ${user?.name || "Member"}`
          );
        }

        return {
          ok: true,
          user,
        };
      } catch (error) {
        return {
          ok: false,
          error:
            error?.message ||
            "Authentication failed.",
        };
      }
    },
    [
      auth,
      authModal.requireForAdmin,
      pendingCheckout,
      finalizeOrder,
      adminSection,
      triggerToast,
    ]
  );

  // Calculate related products from the same data source.
  const relatedProducts = useMemo(() => {
    if (!selectedProduct) return [];

    return products
      .filter(
        (product) =>
          String(product.id) !==
            String(selectedProduct.id) &&
          (
            product.gender === selectedProduct.gender ||
            product.category === selectedProduct.category
          )
      )
      .slice(0, 4);
  }, [products, selectedProduct]);

  // Separate Admin Console shell (no customer Navbar, CartDrawer, WishlistDrawer, or Footer).
  if (isAdminPanelActive) {
    return (
      <div className="admin-shell">
        <header className="admin-topbar">
          <div>
            <strong>Sisterhood Admin Console</strong>
            <span> · {auth.user?.email || "Restricted"}</span>
          </div>

          <div className="admin-topbar-actions">
            <button
              type="button"
              onClick={() => handleOpenAdmin("orders")}
            >
              Orders
            </button>
            <button
              type="button"
              onClick={() => handleOpenAdmin("products")}
            >
              Products
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("home")}
            >
              Customer Storefront
            </button>
            {auth.user && (
              <button
                type="button"
                onClick={() => {
                  auth.logout();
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
          {!auth.user ? (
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
              <p>403 — This account does not have admin access.</p>
              <button
                type="button"
                onClick={() => handleNavigate("home")}
              >
                Return to Customer Storefront
              </button>
            </div>
          ) : adminLoading ? (
            <div role="status">Loading admin console...</div>
          ) : adminError ? (
            <div role="alert">{adminError}</div>
          ) : adminSection === "products" ? (
            <section>
              <h2>Products ({adminProducts.length})</h2>
              <ul>
                {adminProducts.map((p) => (
                  <li key={p._id || p.slug}>
                    <span>
                      {p.title} ({p.slug}) — NPR {p.priceNpr}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateProductStockOrPrice(p._id, {
                          inStock: !p.inStock,
                        })
                      }
                    >
                      {p.inStock ? "Mark Out of Stock" : "Mark In Stock"}
                    </button>
                  </li>
                ))}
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
                      {o.orderNumber} · {o.status} · NPR {o.totalNpr} ·{" "}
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
        </main>

        <AuthModal
          isOpen={authModal.open}
          initialMode="login"
          requireForOrder={false}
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
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenOrders={() => setIsOrdersOpen(true)}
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

          setIsOrdersOpen(false);

          triggerToast(
            "Logged out of Sisterhood Atelier"
          );
        }}
        user={auth.user}
        cartCount={cart.itemCount}
        wishlistCount={wishlist.wishlistCount}
      />

      <main className="app-main">
        <AnimatePresence mode="wait">
          {activeView === "home" && (
            <motion.div
              key="view-home"
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0 }
              }
              animate={{ opacity: 1 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0 }
              }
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
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, y: 12 }
              }
              animate={{
                opacity: 1,
                y: 0,
              }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0 }
              }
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
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, y: 16 }
              }
              animate={{
                opacity: 1,
                y: 0,
              }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0 }
              }
              transition={{
                duration: prefersReducedMotion ? 0.12 : 0.3,
              }}
            >
              <ProductDetails
                product={selectedProduct}
                relatedProducts={relatedProducts}
                onBack={() =>
                  handleNavigate("collections", {
                    filter: activeFilter,
                  })
                }
                onOpenProduct={handleOpenProduct}
                onQuickView={setQuickViewProduct}
                onAddToBag={handleAddToBag}
                onToggleWishlist={handleToggleWishlist}
                isWishlisted={wishlist.isWishlisted(
                  selectedProduct.id
                )}
                isProductWishlisted={wishlist.isWishlisted}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {productsLoading && (
          <div
            className="products-loading"
            role="status"
            aria-live="polite"
          >
            Loading collection...
          </div>
        )}

        {!productsLoading &&
          products.length === 0 &&
          activeView !== "product" && (
            <div
              className="products-empty"
              role="status"
            >
              No products are currently available.
            </div>
          )}

        {productsError && productsSource === "local" && (
          <div
            className="products-api-warning"
            role="status"
          >
            Showing locally available products because the
            product server is currently unavailable.
          </div>
        )}
      </main>

      <Footer
        onNavigate={handleNavigate}
        onNavigateCollections={handleNavigateCollections}
      />

      <ProductQuickView
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToBag={handleAddToBag}
        onToggleWishlist={handleToggleWishlist}
        isWishlisted={
          quickViewProduct
            ? wishlist.isWishlisted(quickViewProduct.id)
            : false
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
        subtotal={cart.subtotal}
        user={auth.user}
        onRequireAuth={handleRequireAuthForOrder}
        onUpdateQuantity={cart.updateQuantity}
        onRemoveItem={cart.removeItem}
        onClearCart={cart.clearCart}
        onOrderConfirmed={(orderNumber) =>
          triggerToast(
            `Sisterhood Atelier Order ${orderNumber} placed`
          )
        }
      />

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

      <OrdersDrawer
        open={isOrdersOpen}
        onClose={() => setIsOrdersOpen(false)}
        user={auth.user}
      />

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
        onToast={triggerToast}
      />

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            aria-live="polite"
            className="maison-toast"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 24 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 24 }
            }
            transition={{
              duration: prefersReducedMotion ? 0.12 : 0.22,
            }}
          >
            <CheckCircle2
              size={16}
              className="toast-icon"
              aria-hidden="true"
            />

            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
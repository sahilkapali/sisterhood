import React, { useState, useEffect, useCallback, useMemo } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
import { PRODUCTS } from "./data/products.js";
import { useCart } from "./hooks/useCart.js";
import { useWishlist } from "./hooks/useWishlist.js";
import { useAuth } from "./hooks/useAuth.js";
import { apiRequest } from "./utils/api.js";
import { CheckCircle2 } from "lucide-react";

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
    (f) => f.toLowerCase() === String(candidate).trim().toLowerCase()
  );
  return matched || String(candidate).trim() || "All";
}

function parseHashRoute(hashStr = "") {
  const raw = decodeURIComponent(hashStr).replace(/^#\/?/, "");
  if (!raw || raw === "home") {
    return { view: "home", filter: "All", product: null, scrollTop: true };
  }

  if (raw === "about" || raw === "contact") {
    return {
      view: "home",
      filter: "All",
      product: null,
      sectionId: "maison-footer",
    };
  }

  if (raw.startsWith("piece/")) {
    const pieceId = raw.slice("piece/".length).trim();
    const matched = PRODUCTS.find((p) => String(p.id) === pieceId);
    if (matched) {
      return {
        view: "product",
        filter: "All",
        product: matched,
        scrollTop: true,
      };
    }
  }

  if (raw.startsWith("archive")) {
    const parts = raw.split("/");
    const candidate = parts[1] || "All";
    return {
      view: "collections",
      filter: normalizeFilterValue(candidate),
      product: null,
      scrollTop: true,
    };
  }

  if (raw.startsWith("collections")) {
    const parts = raw.split("/");
    const candidate = parts[1] || "All";
    return {
      view: "home",
      filter: normalizeFilterValue(candidate),
      product: null,
      sectionId: "home-collections",
    };
  }

  return { view: "home", filter: "All", product: null, scrollTop: true };
}

function setHashSafely(nextHash) {
  if (typeof window === "undefined") return;
  const formatted = nextHash.startsWith("#") ? nextHash : `#${nextHash}`;
  if (window.location.hash !== formatted) {
    window.history.replaceState(null, "", formatted);
  }
}

export default function App() {
  const initialState = useMemo(
    () =>
      typeof window === "undefined"
        ? { view: "home", filter: "All", product: null, scrollTop: true }
        : parseHashRoute(window.location.hash || ""),
    []
  );

  const [activeView, setActiveView] = useState(initialState.view); // 'home' | 'collections' | 'product'
  const [activeFilter, setActiveFilter] = useState(initialState.filter);
  const [selectedProduct, setSelectedProduct] = useState(initialState.product);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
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
  });

  const cart = useCart();
  const wishlist = useWishlist();
  const auth = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const triggerToast = useCallback((message) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!pendingScroll) return;

    if (pendingScroll.topOnly) {
      if (
        activeView === "home" ||
        activeView === "collections" ||
        activeView === "product"
      ) {
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion
            ? "auto"
            : pendingScroll.behavior || "smooth",
        });
        setPendingScroll(null);
      }
      return;
    }

    if (activeView !== "home") return;

    let cancelled = false;
    let attempts = 0;
    const maxAttempts = 20;

    const tryScroll = () => {
      if (cancelled) return;
      const el = document.getElementById(pendingScroll.id);
      if (el) {
        const headerOffset = 76;
        const elementPosition =
          el.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({
          top: Math.max(0, elementPosition - headerOffset),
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
  }, [activeView, pendingScroll, prefersReducedMotion]);

  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseHashRoute(window.location.hash || "");
      setActiveFilter(parsed.filter);

      if (parsed.view === "product" && parsed.product) {
        setSelectedProduct(parsed.product);
        setActiveView("product");
        setPendingScroll({ topOnly: true, behavior: "smooth" });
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
  }, []);

  const handleFilterChange = useCallback((nextFilter) => {
    const normalized = normalizeFilterValue(nextFilter);
    setActiveFilter(normalized);
    setHashSafely(`#collections/${normalized}`);
  }, []);

  const handleNavigate = useCallback((nextView, payload = {}) => {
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
      setHashSafely("#about");
      setPendingScroll({ id: "maison-footer", behavior: "smooth" });
    }
  }, []);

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
    setHashSafely(`#piece/${encodeURIComponent(String(product.id))}`);
    setPendingScroll({ topOnly: true, behavior: "smooth" });
  }, []);

  const handleAddToBag = useCallback(
    (product, options = {}) => {
      if (!product) return;
      cart.addItem(product, options);
      triggerToast(`Added "${product.name}" to your Sisterhood Bag`);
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

  const finalizeOrder = useCallback(
    async (draftOrder) => {
      if (!draftOrder || cart.items.length === 0) return;

      try {
        const payload = {
          items: cart.items.map((item) => ({
            productId: item.productId || item._id || undefined,
            slug: item.slug || item.id,
            title: item.name || item.title,
            colorName: item.shade || item.color || item.colorName || "",
            size: item.size || "M",
            quantity: Math.max(1, Number(item.quantity) || 1),
          })),
          deliveryZone:
            draftOrder.deliveryZone ||
            (draftOrder.zone === "outside"
              ? "outside_valley"
              : "kathmandu_valley"),
          paymentMethod: draftOrder.paymentMethod || "cod",
          shippingAddress: {
            fullName: draftOrder.customerName,
            phone: draftOrder.phone,
            city: draftOrder.district,
            addressLine: draftOrder.address,
          },
        };

        const data = await apiRequest("/orders", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        const orderNum = data?.order?.orderNumber || "SH-CONFIRMED";
        setPendingCheckout(null);
        cart.clearCart();
        setIsCartOpen(false);
        triggerToast(`Sisterhood Atelier Order ${orderNum} placed`);
      } catch (err) {
        triggerToast(err?.message || "Could not complete your order.");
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
    });
  }, []);

  const handleAuthSuccess = useCallback(
    async (mode, payload) => {
      try {
        const user =
          mode === "register"
            ? await auth.register(payload)
            : await auth.login(payload);

        setAuthModal({ open: false, mode: "login", requireForOrder: false });

        if (pendingCheckout) {
          await finalizeOrder(pendingCheckout);
        } else {
          triggerToast(`Welcome, ${user?.name || "Member"}`);
        }

        return { ok: true, user };
      } catch (err) {
        return {
          ok: false,
          error: err?.message || "Authentication failed.",
        };
      }
    },
    [auth, pendingCheckout, finalizeOrder, triggerToast]
  );

  const relatedProducts = useMemo(() => {
    if (!selectedProduct) return [];
    return PRODUCTS.filter(
      (p) =>
        p.id !== selectedProduct.id &&
        (p.gender === selectedProduct.gender ||
          p.category === selectedProduct.category)
    ).slice(0, 4);
  }, [selectedProduct]);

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
          setAuthModal({ open: true, mode, requireForOrder: false });
        }}
        onLogout={() => {
          auth.logout();
          setIsOrdersOpen(false);
          triggerToast("Logged out of Sisterhood Atelier");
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
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.12 : 0.3 }}
            >
              <Home
                products={PRODUCTS}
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
              transition={{ duration: prefersReducedMotion ? 0.12 : 0.3 }}
            >
              <Collections
                products={PRODUCTS}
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
              transition={{ duration: prefersReducedMotion ? 0.12 : 0.3 }}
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
          quickViewProduct ? wishlist.isWishlisted(quickViewProduct.id) : false
        }
        onViewFullDetails={(prod) => {
          setQuickViewProduct(null);
          handleOpenProduct(prod);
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
          triggerToast(`Sisterhood Atelier Order ${orderNumber} placed`)
        }
      />

      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        wishlistIds={wishlist.wishlistIds}
        products={PRODUCTS}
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
        products={PRODUCTS}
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
          setAuthModal({ open: false, mode: "login", requireForOrder: false });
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
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
            transition={{ duration: prefersReducedMotion ? 0.12 : 0.22 }}
          >
            <CheckCircle2 size={16} className="toast-icon" aria-hidden="true" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
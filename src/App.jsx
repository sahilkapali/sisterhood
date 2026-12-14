import React, { useState, useEffect, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Navbar from "./components/Navbar.jsx";
import Home from "./pages/Home.jsx";
import ProductDetails from "./pages/ProductDetails.jsx";
import ProductQuickView from "./components/ProductQuickView.jsx";
import CartDrawer from "./components/CartDrawer.jsx";
import WishlistDrawer from "./components/WishlistDrawer.jsx";
import SearchOverlay from "./components/SearchOverlay.jsx";
import AuthModal from "./components/AuthModal.jsx";
import Footer from "./components/Footer.jsx";
import { PRODUCTS } from "./data/products.js";
import { useCart } from "./hooks/useCart.js";
import { useWishlist } from "./hooks/useWishlist.js";
import { useAuth } from "./hooks/useAuth.js";
import { CheckCircle2 } from "lucide-react";

const VALID_FILTERS = ["All", "Women", "Men"];

function parseInitialHash() {
  if (typeof window === "undefined") {
    return { view: "home", filter: "All", product: null, scrollTop: true };
  }

  const raw = decodeURIComponent(window.location.hash || "").replace(/^#\/?/, "");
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
      return { view: "product", filter: "All", product: matched, scrollTop: true };
    }
  }

  if (raw.startsWith("collections")) {
    const parts = raw.split("/");
    const candidate = parts[1] || "All";
    const normalized =
      VALID_FILTERS.find((f) => f.toLowerCase() === candidate.toLowerCase()) ||
      "All";
    return {
      view: "home",
      filter: normalized,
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
  const initialState = parseInitialHash();

  const [activeView, setActiveView] = useState(initialState.view); // 'home' | 'product'
  const [activeFilter, setActiveFilter] = useState(initialState.filter);
  const [selectedProduct, setSelectedProduct] = useState(initialState.product);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [pendingScroll, setPendingScroll] = useState(() => {
    if (initialState.sectionId) {
      return { id: initialState.sectionId, behavior: "auto" };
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

  const triggerToast = useCallback((message) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Execute queued scroll once the target view/element is mounted
  useEffect(() => {
    if (!pendingScroll) return;

    if (pendingScroll.topOnly) {
      if (activeView === "home" || activeView === "product") {
        window.scrollTo({ top: 0, behavior: pendingScroll.behavior || "smooth" });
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
        const elementPosition = el.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({
          top: Math.max(0, elementPosition - headerOffset),
          behavior: pendingScroll.behavior || "smooth",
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
  }, [activeView, pendingScroll]);

  // Support browser Back / Forward hash changes
  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseInitialHash();
      setActiveFilter(parsed.filter);

      if (parsed.view === "product" && parsed.product) {
        setSelectedProduct(parsed.product);
        setActiveView("product");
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

  const handleFilterChange = (nextFilter) => {
    const normalized = VALID_FILTERS.includes(nextFilter) ? nextFilter : "All";
    setActiveFilter(normalized);
    setHashSafely(`#collections/${normalized}`);
  };

  const handleNavigate = (destination, options = {}) => {
    if (destination === "home") {
      setActiveView("home");
      setHashSafely("#home");
      if (options.sectionId) {
        setPendingScroll({ id: options.sectionId, behavior: "smooth" });
      } else {
        setPendingScroll({ topOnly: true, behavior: "smooth" });
      }
      return;
    }

    if (
      destination === "collections" ||
      destination === "men" ||
      destination === "women"
    ) {
      const nextFilter =
        destination === "men"
          ? "Men"
          : destination === "women"
            ? "Women"
            : options.filter || "All";

      const normalized = VALID_FILTERS.includes(nextFilter) ? nextFilter : "All";
      setActiveFilter(normalized);
      setActiveView("home");
      setHashSafely(`#collections/${normalized}`);
      setPendingScroll({ id: "home-collections", behavior: "smooth" });
      return;
    }

    if (destination === "about" || destination === "contact") {
      setActiveView("home");
      setHashSafely("#about");
      setPendingScroll({ id: "maison-footer", behavior: "smooth" });
    }
  };

  const handleOpenProduct = (product) => {
    if (!product) return;
    setSelectedProduct(product);
    setActiveView("product");
    setHashSafely(`#piece/${encodeURIComponent(String(product.id))}`);
    setPendingScroll({ topOnly: true, behavior: "smooth" });
  };

  const handleAddToBag = (product, options = {}) => {
    cart.addItem(product, options);
    triggerToast(`Added "${product.name}" to your Sisterhood Bag`);
  };

  const handleToggleWishlist = (product) => {
    const alreadySaved = wishlist.isWishlisted(product.id);
    wishlist.toggleWishlist(product.id);
    triggerToast(
      alreadySaved
        ? `Removed "${product.name}" from Wishlist`
        : `Saved "${product.name}" to Wishlist`
    );
  };

  const finalizeOrder = () => {
    const orderNum = `SH-${Math.floor(100000 + Math.random() * 900000)}`;
    setPendingCheckout(null);
    cart.clearCart();
    setIsCartOpen(false);
    triggerToast(`Sisterhood Atelier Order ${orderNum} placed`);
  };

  const handleRequireAuthForOrder = (draftOrder) => {
    setPendingCheckout(draftOrder);
    setAuthModal({
      open: true,
      mode: "login",
      requireForOrder: true,
    });
  };

  const handleAuthSuccess = (mode, payload) => {
    const result =
      mode === "register" ? auth.register(payload) : auth.login(payload);
    if (!result.ok) {
      return result;
    }

    setAuthModal({ open: false, mode: "login", requireForOrder: false });
    if (pendingCheckout) {
      finalizeOrder();
    } else {
      triggerToast(`Welcome, ${result.user.name}`);
    }
    return result;
  };

  return (
    <div className="app-shell">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAuth={(mode = "login") => {
          setPendingCheckout(null);
          setAuthModal({ open: true, mode, requireForOrder: false });
        }}
        onLogout={() => {
          auth.logout();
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
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
            >
              <Home
                products={PRODUCTS}
                activeFilter={activeFilter}
                onFilterChange={handleFilterChange}
                onNavigate={handleNavigate}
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
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
            >
              <ProductDetails
                product={selectedProduct}
                relatedProducts={PRODUCTS.filter(
                  (p) =>
                    p.id !== selectedProduct.id &&
                    (p.gender === selectedProduct.gender ||
                      p.category === selectedProduct.category)
                ).slice(0, 4)}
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
        onNavigateCollections={(filter) =>
          handleNavigate("collections", { filter })
        }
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
      />

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            className="maison-toast"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
          >
            <CheckCircle2 size={16} className="toast-icon" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
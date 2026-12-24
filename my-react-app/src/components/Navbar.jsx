import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  Heart,
  ShoppingBag,
  Menu,
  X,
  User,
  LogOut,
  Package,
  Shield,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "home", label: "Home", targetId: "maison-heritage" },
  { id: "collections", label: "Collections", targetId: "home-collections" },
  { id: "about", label: "About Us", targetId: "maison-footer" },
];

export default function Navbar({
  activeView = "home",
  view,
  onNavigate,
  onOpenSearch,
  onOpenWishlist,
  onOpenOrders,
  onOpenCart,
  onOpenAuth,
  onLogout,
  user = null,
  cartCount = 0,
  wishlistCount = 0,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState("home");

  const mobilePanelRef = useRef(null);
  const mobileCloseRef = useRef(null);
  const mobileTriggerRef = useRef(null);
  const manualLockUntilRef = useRef(0);
  const wasMobileOpenRef = useRef(false);

  const currentView = activeView ?? view ?? "home";
  const firstName = user?.name?.trim()?.split(/\s+/)[0] || "";
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    const syncScrollState = () => {
      const scrollY = window.scrollY;
      setScrolled(scrollY > 12);

      if (currentView !== "home") return;
      if (Date.now() < manualLockUntilRef.current) return;

      const offsetTrigger = 160;
      const aboutEl = document.getElementById("maison-footer");
      const collectionsEl = document.getElementById("home-collections");

      const docHeight = document.documentElement.scrollHeight;
      const nearBottom = window.innerHeight + scrollY >= docHeight - 80;

      if (nearBottom) {
        setActiveNav("about");
        return;
      }

      if (aboutEl && aboutEl.getBoundingClientRect().top <= offsetTrigger) {
        setActiveNav("about");
        return;
      }

      if (
        collectionsEl &&
        collectionsEl.getBoundingClientRect().top <= offsetTrigger
      ) {
        setActiveNav("collections");
        return;
      }

      setActiveNav("home");
    };

    syncScrollState();
    window.addEventListener("scroll", syncScrollState, { passive: true });
    window.addEventListener("resize", syncScrollState, { passive: true });
    return () => {
      window.removeEventListener("scroll", syncScrollState);
      window.removeEventListener("resize", syncScrollState);
    };
  }, [currentView]);

  useEffect(() => {
    if (currentView === "collections") {
      setActiveNav("collections");
      return;
    }
    if (currentView !== "home") return;

    const rawHash = decodeURIComponent(window.location.hash || "").replace(
      /^#\/?/,
      ""
    );
    if (rawHash.startsWith("collections") || rawHash.startsWith("archive")) {
      setActiveNav("collections");
    } else if (rawHash === "about" || rawHash === "contact") {
      setActiveNav("about");
    } else if (window.scrollY < 120) {
      setActiveNav("home");
    }
  }, [currentView]);

  useEffect(() => {
    if (!mobileOpen) {
      if (wasMobileOpenRef.current) {
        wasMobileOpenRef.current = false;
        mobileTriggerRef.current?.focus();
      }
      return;
    }

    wasMobileOpenRef.current = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = setTimeout(() => {
      mobileCloseRef.current?.focus();
    }, 50);

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setMobileOpen(false);
        return;
      }

      if (e.key === "Tab" && mobilePanelRef.current) {
        const focusables = Array.from(
          mobilePanelRef.current.querySelectorAll(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const isItemActive = (item) => {
    if (currentView === "collections") return item.id === "collections";
    if (currentView !== "home") return false;
    return activeNav === item.id;
  };

  const handleNavClick = (item) => {
    setMobileOpen(false);
    setActiveNav(item.id);
    manualLockUntilRef.current = Date.now() + 800;

    if (item.id === "home") {
      onNavigate?.("home");
      return;
    }

    if (item.id === "collections") {
      onNavigate?.("collections", { filter: "All" });
      return;
    }

    if (item.id === "about") {
      onNavigate?.("about");
    }
  };

  const safeCartCount = Math.max(0, Number(cartCount) || 0);
  const safeWishlistCount = Math.max(0, Number(wishlistCount) || 0);

  return (
    <>
      <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
        <div className="container navbar-inner">
          <button
            type="button"
            className="brand-lockup"
            onClick={() => handleNavClick({ id: "home", label: "Home" })}
            aria-label="Sisterhood Home"
          >
            <span className="brand-title">SISTERHOOD</span>
            <span className="brand-sub">QUIET COMFORT • ENDURING GRACE</span>
          </button>

          <nav className="desktop-nav" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => {
              const active = isItemActive(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  className={`nav-link-btn ${active ? "is-active" : ""}`}
                  onClick={() => handleNavClick(item)}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="nav-actions">
            {user ? (
              <button
                type="button"
                className="nav-auth-btn is-authenticated"
                onClick={() => onLogout?.()}
                aria-label={`Logout ${user.name || "Account"}`}
                title={`Logged in as ${user.name || "Account"} — Click to logout`}
              >
                <span className="nav-auth-icon-wrap" aria-hidden="true">
                  <User size={15} className="nav-auth-icon" />
                </span>
                <span className="nav-auth-label">{firstName || "Account"}</span>
                <LogOut
                  size={13}
                  className="nav-auth-logout"
                  aria-hidden="true"
                />
              </button>
            ) : (
              <button
                type="button"
                className="nav-auth-btn"
                onClick={() => onOpenAuth?.("login")}
                aria-label="Login"
                title="Login"
              >
                <span className="nav-auth-icon-wrap" aria-hidden="true">
                  <User size={15} className="nav-auth-icon" />
                </span>
                <span className="nav-auth-label">Login</span>
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                className="icon-nav-btn"
                onClick={() => onNavigate?.("admin", { section: "orders" })}
                aria-label="Admin Console"
                title="Admin Console"
              >
                <Shield size={17} aria-hidden="true" />
              </button>
            )}

            {user && !isAdmin && (
              <button
                type="button"
                className="icon-nav-btn"
                onClick={() => onOpenOrders?.()}
                aria-label="My Orders"
                title="My Orders"
              >
                <Package size={17} aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              className="icon-nav-btn"
              onClick={() => onOpenSearch?.()}
              aria-label="Search catalog"
              title="Search"
            >
              <Search size={17} aria-hidden="true" />
            </button>

            {!isAdmin && (
              <button
                type="button"
                className="icon-nav-btn"
                onClick={() => onOpenWishlist?.()}
                aria-label={
                  safeWishlistCount > 0
                    ? `Open wishlist (${safeWishlistCount} saved)`
                    : "Open wishlist"
                }
                title="Wishlist"
              >
                <Heart size={17} aria-hidden="true" />
                {safeWishlistCount > 0 && (
                  <span className="nav-badge-count">{safeWishlistCount}</span>
                )}
              </button>
            )}

            <button
              type="button"
              className="nav-bag-btn"
              onClick={() => onOpenCart?.()}
              aria-label={
                safeCartCount > 0
                  ? `Open shopping bag (${safeCartCount} items)`
                  : "Open shopping bag"
              }
            >
              <ShoppingBag size={16} aria-hidden="true" />
              <span className="nav-bag-label">Bag</span>
              {safeCartCount > 0 && (
                <span className="nav-bag-count">{safeCartCount}</span>
              )}
            </button>

            <button
              ref={mobileTriggerRef}
              type="button"
              className="mobile-menu-trigger"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? (
                <X size={20} aria-hidden="true" />
              ) : (
                <Menu size={20} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div
          className="mobile-nav-backdrop"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            id="mobile-nav-drawer"
            ref={mobilePanelRef}
            className="mobile-nav-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-nav-header">
              <div>
                <div className="brand-title">SISTERHOOD</div>
                <div className="brand-sub">QUIET COMFORT • ENDURING GRACE</div>
              </div>
              <button
                ref={mobileCloseRef}
                type="button"
                className="icon-nav-btn"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="mobile-nav-links">
              {NAV_ITEMS.map((item) => {
                const active = isItemActive(item);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    className={`mobile-nav-link ${active ? "is-active" : ""}`}
                    onClick={() => handleNavClick(item)}
                  >
                    <span>{item.label}</span>
                    <span className="mobile-nav-arrow" aria-hidden="true">
                      -&gt;
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mobile-nav-utilities">
              {isAdmin && (
                <button
                  type="button"
                  className="btn-outline full-width"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate?.("admin", { section: "orders" });
                  }}
                >
                  <Shield size={15} aria-hidden="true" /> Admin Console
                </button>
              )}

              {user ? (
                <>
                  {!isAdmin && (
                    <button
                      type="button"
                      className="btn-outline full-width"
                      onClick={() => {
                        setMobileOpen(false);
                        onOpenOrders?.();
                      }}
                    >
                      <Package size={15} aria-hidden="true" /> My Orders
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-outline full-width"
                    onClick={() => {
                      setMobileOpen(false);
                      onLogout?.();
                    }}
                  >
                    <LogOut size={15} aria-hidden="true" /> Logout (
                    {firstName || "Account"})
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn-outline full-width"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth?.("login");
                  }}
                >
                  <User size={15} aria-hidden="true" /> Login / Register
                </button>
              )}

              <button
                type="button"
                className="btn-outline full-width"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenSearch?.();
                }}
              >
                <Search size={15} aria-hidden="true" /> Search Pieces
              </button>

              {!isAdmin && (
                <button
                  type="button"
                  className="btn-outline full-width"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenWishlist?.();
                  }}
                >
                  <Heart size={15} aria-hidden="true" /> Wishlist ({safeWishlistCount})
                </button>
              )}

              <button
                type="button"
                className="btn-primary-gold full-width"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenCart?.();
                }}
              >
                <ShoppingBag size={15} aria-hidden="true" /> Atelier Bag (
                {safeCartCount})
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
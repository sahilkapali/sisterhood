import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  Heart,
  ShoppingBag,
  Menu,
  X,
  User,
  LogOut,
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
  onOpenCart,
  onOpenAuth,
  onLogout,
  user = null,
  cartCount = 0,
  wishlistCount = 0,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [activeNav, setActiveNav] = useState("home");

  const mobilePanelRef = useRef(null);
  const mobileCloseRef = useRef(null);
  const mobileTriggerRef = useRef(null);
  const manualLockUntilRef = useRef(0);

  const currentView = activeView ?? view ?? "home";
  const firstName = user?.name?.trim()?.split(/\s+/)[0] || "";

  useEffect(() => {
    const syncScrollState = () => {
      const scrollY = window.scrollY;
      setScrolled(scrollY > 12);

      const lookbookEl = document.querySelector(".lookbook-360-section");
      let hideThreshold = 260;

      if (lookbookEl) {
        const rect = lookbookEl.getBoundingClientRect();
        const lookbookTopDoc = rect.top + scrollY;
        const lookbookHeight = lookbookEl.offsetHeight || rect.height || 0;
        hideThreshold = lookbookTopDoc + lookbookHeight * 0.25;
      } else if (currentView !== "home") {
        hideThreshold = Math.max(200, window.innerHeight * 0.25);
      }

      setHidden(scrollY >= hideThreshold);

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

      if (aboutEl) {
        const aboutTop = aboutEl.getBoundingClientRect().top;
        if (aboutTop <= offsetTrigger) {
          setActiveNav("about");
          return;
        }
      }

      if (collectionsEl) {
        const collectionsTop = collectionsEl.getBoundingClientRect().top;
        if (collectionsTop <= offsetTrigger) {
          setActiveNav("collections");
          return;
        }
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
    if (currentView !== "home") return;
    const rawHash = decodeURIComponent(window.location.hash || "").replace(
      /^#\/?/,
      ""
    );
    if (rawHash.startsWith("collections")) {
      setActiveNav("collections");
    } else if (rawHash === "about" || rawHash === "contact") {
      setActiveNav("about");
    } else if (window.scrollY < 120) {
      setActiveNav("home");
    }
  }, [currentView]);

  useEffect(() => {
    if (!mobileOpen) return;

    setHidden(false);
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
      mobileTriggerRef.current?.focus();
    };
  }, [mobileOpen]);

  const isItemActive = (item) => {
    if (currentView !== "home") return false;
    return activeNav === item.id;
  };

  const handleNavClick = (item) => {
    setMobileOpen(false);
    setHidden(false);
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

  return (
    <>
      <style>{`
        .site-header {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: var(--z-sticky);
          width: 100%;
          background: transparent;
          color: #faf7f2;
          transition:
            background-color 0.55s ease,
            backdrop-filter 0.55s ease,
            box-shadow 0.55s ease;
        }
        .site-header.is-scrolled {
          background: rgba(28, 22, 18, 0.72);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          box-shadow: 0 10px 30px rgba(15, 12, 10, 0.28);
        }
        .site-header .navbar-inner {
          transform: translateY(0);
          opacity: 1;
          transition:
            height 0.28s ease,
            transform 0.42s cubic-bezier(0.22, 1, 0.36, 1) 0s,
            opacity 0.32s ease 0s;
        }
        .site-header.is-hidden .navbar-inner {
          transform: translateY(-115%);
          opacity: 0;
          pointer-events: none;
          transition:
            height 0.28s ease,
            transform 0.42s cubic-bezier(0.22, 1, 0.36, 1) 0.16s,
            opacity 0.34s ease 0.16s;
        }
        .nav-auth-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          height: 36px;
          width: auto;
          min-width: fit-content;
          padding: 0 14px;
          border-radius: 999px;
          border: 1px solid rgba(215, 174, 104, 0.38);
          background: rgba(44, 37, 31, 0.45);
          color: #faf7f2;
          font-size: 0.78rem;
          font-weight: 500;
          letter-spacing: 0.04em;
          line-height: 1;
          white-space: nowrap;
          flex-shrink: 0;
          cursor: pointer;
          transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.18s ease, height 0.25s ease;
        }
        .site-header.is-scrolled .nav-auth-btn {
          height: 32px;
          padding: 0 12px;
        }
        .nav-auth-btn:hover {
          background: rgba(215, 174, 104, 0.22);
          border-color: rgba(215, 174, 104, 0.78);
          transform: translateY(-1px);
        }
        .nav-auth-btn:focus-visible {
          outline: 2px solid #d7ae68;
          outline-offset: 2px;
        }
        .nav-auth-icon {
          color: #d7ae68;
          flex-shrink: 0;
        }
        .nav-auth-logout {
          color: rgba(250, 247, 242, 0.75);
          flex-shrink: 0;
        }
        @media (max-width: 520px) {
          .nav-auth-btn {
            width: 36px;
            min-width: 36px;
            padding: 0;
            border-radius: 50%;
            gap: 0;
          }
          .nav-auth-label,
          .nav-auth-logout {
            display: none;
          }
        }
      `}</style>

      <header
        className={`site-header ${scrolled ? "is-scrolled" : ""} ${
          hidden && !mobileOpen ? "is-hidden" : ""
        }`}
      >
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
                className="nav-auth-btn"
                onClick={() => onLogout?.()}
                aria-label={`Logout ${user.name}`}
                title={`Logged in as ${user.name} — Click to logout`}
              >
                <User size={15} className="nav-auth-icon" aria-hidden="true" />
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
                <User size={15} className="nav-auth-icon" aria-hidden="true" />
                <span className="nav-auth-label">Login</span>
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

            <button
              type="button"
              className="icon-nav-btn"
              onClick={() => onOpenWishlist?.()}
              aria-label={
                wishlistCount > 0
                  ? `Open wishlist (${wishlistCount} saved)`
                  : "Open wishlist"
              }
              title="Wishlist"
            >
              <Heart size={17} aria-hidden="true" />
              {wishlistCount > 0 && (
                <span className="nav-badge-count">{wishlistCount}</span>
              )}
            </button>

            <button
              type="button"
              className="nav-bag-btn"
              onClick={() => onOpenCart?.()}
              aria-label={
                cartCount > 0
                  ? `Open shopping bag (${cartCount} items)`
                  : "Open shopping bag"
              }
            >
              <ShoppingBag size={16} aria-hidden="true" />
              <span className="nav-bag-label">Bag</span>
              {cartCount > 0 && (
                <span className="nav-bag-count">{cartCount}</span>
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
                      →
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mobile-nav-utilities">
              {user ? (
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
              <button
                type="button"
                className="btn-outline full-width"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenWishlist?.();
                }}
              >
                <Heart size={15} aria-hidden="true" /> Wishlist ({wishlistCount})
              </button>
              <button
                type="button"
                className="btn-primary-gold full-width"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenCart?.();
                }}
              >
                <ShoppingBag size={15} aria-hidden="true" /> Atelier Bag (
                {cartCount})
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
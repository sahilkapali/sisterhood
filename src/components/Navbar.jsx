import React, { useState, useEffect } from "react";
import {
  Search,
  Heart,
  ShoppingBag,
  Menu,
  X,
  Sparkles,
  User,
  LogOut,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "home", label: "Home" },
  { id: "collections", label: "Collections", targetId: "home-collections" },
  { id: "about", label: "About Us", targetId: "maison-footer" },
];

export default function Navbar({
  activeView = "home",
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
  const [activeNav, setActiveNav] = useState("home");

  const firstName = user?.name?.trim()?.split(/\s+/)[0] || "";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const isItemActive = (item) => {
    if (activeView !== "home") return false;
    return activeNav === item.id;
  };

  const handleNavClick = (item) => {
    setMobileOpen(false);
    setActiveNav(item.id);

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
          border: 1px solid rgba(184, 142, 74, 0.36);
          background: rgba(255, 255, 255, 0.85);
          color: #1f1a16;
          font-size: 0.78rem;
          font-weight: 500;
          letter-spacing: 0.04em;
          line-height: 1;
          white-space: nowrap;
          flex-shrink: 0;
          cursor: pointer;
          transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.18s ease;
        }
        .nav-auth-btn:hover {
          background: rgba(215, 174, 104, 0.18);
          border-color: rgba(184, 142, 74, 0.72);
          transform: translateY(-1px);
        }
        .nav-auth-btn:focus-visible {
          outline: 2px solid #b88e4a;
          outline-offset: 2px;
        }
        .nav-auth-icon {
          color: #9c7332;
          flex-shrink: 0;
        }
        .nav-auth-logout {
          color: rgba(31, 26, 22, 0.68);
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

      <div className="navbar-top-ribbon">
        <div className="container navbar-ribbon-inner">
          <span>
            <Sparkles size={12} /> HAND-LOOMED SILK &amp; CASHMERE ATELIER
          </span>
          <span className="ribbon-right">COMPLIMENTARY INSURED COURIER</span>
        </div>
      </div>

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
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-link-btn ${isItemActive(item) ? "is-active" : ""}`}
                onClick={() => handleNavClick(item)}
              >
                {item.label}
              </button>
            ))}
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
                <User size={15} className="nav-auth-icon" />
                <span className="nav-auth-label">{firstName || "Account"}</span>
                <LogOut size={13} className="nav-auth-logout" />
              </button>
            ) : (
              <button
                type="button"
                className="nav-auth-btn"
                onClick={() => onOpenAuth?.("login")}
                aria-label="Login"
                title="Login"
              >
                <User size={15} className="nav-auth-icon" />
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
              <Search size={17} />
            </button>

            <button
              type="button"
              className="icon-nav-btn"
              onClick={() => onOpenWishlist?.()}
              aria-label="Open wishlist"
              title="Wishlist"
            >
              <Heart size={17} />
              {wishlistCount > 0 && (
                <span className="nav-badge-count">{wishlistCount}</span>
              )}
            </button>

            <button
              type="button"
              className="nav-bag-btn"
              onClick={() => onOpenCart?.()}
              aria-label="Open shopping bag"
            >
              <ShoppingBag size={16} />
              <span className="nav-bag-label">Bag</span>
              {cartCount > 0 && (
                <span className="nav-bag-count">{cartCount}</span>
              )}
            </button>

            <button
              type="button"
              className="mobile-menu-trigger"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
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
            className="mobile-nav-panel"
            aria-label="Mobile Navigation"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-nav-header">
              <div>
                <div className="brand-title">SISTERHOOD</div>
                <div className="brand-sub">QUIET COMFORT • ENDURING GRACE</div>
              </div>
              <button
                type="button"
                className="icon-nav-btn"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="mobile-nav-links">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`mobile-nav-link ${isItemActive(item) ? "is-active" : ""}`}
                  onClick={() => handleNavClick(item)}
                >
                  <span>{item.label}</span>
                  <span className="mobile-nav-arrow">→</span>
                </button>
              ))}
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
                  <LogOut size={15} /> Logout ({firstName || "Account"})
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
                  <User size={15} /> Login / Register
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
                <Search size={15} /> Search Pieces
              </button>
              <button
                type="button"
                className="btn-outline full-width"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenWishlist?.();
                }}
              >
                <Heart size={15} /> Wishlist ({wishlistCount})
              </button>
              <button
                type="button"
                className="btn-primary-gold full-width"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenCart?.();
                }}
              >
                <ShoppingBag size={15} /> Atelier Bag ({cartCount})
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
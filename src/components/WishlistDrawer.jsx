import React, { useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { formatNpr } from "../utils/formatPrice.js";

export default function WishlistDrawer({
  isOpen,
  onClose,
  wishlistIds = [],
  products = [],
  onRemove,
  onMoveToBag,
  onOpenProduct,
}) {
  const drawerRef = useRef(null);
  const closeBtnRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const savedProducts = useMemo(() => {
    const idSet = new Set(Array.isArray(wishlistIds) ? wishlistIds : []);
    return (Array.isArray(products) ? products : []).filter((p) =>
      idSet.has(p.id)
    );
  }, [products, wishlistIds]);

  useEffect(() => {
    if (!isOpen) return;

    const previousFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 60);

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose?.();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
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
      previousFocus?.focus?.();
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.12 : 0.2 }}
          onClick={onClose}
        >
          <motion.aside
            ref={drawerRef}
            className="side-drawer wishlist-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Saved Wishlist"
            initial={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
            animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
            transition={
              prefersReducedMotion
                ? { duration: 0.12 }
                : { type: "spring", damping: 30, stiffness: 280 }
            }
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-header">
              <div>
                <span className="eyebrow-gold">PERSONAL ARCHIVE</span>
                <h2 className="drawer-title">
                  WISHLIST ({savedProducts.length})
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="modal-close-btn"
                aria-label="Close wishlist"
                onClick={onClose}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="drawer-body">
              {savedProducts.length === 0 ? (
                <div className="drawer-empty-state">
                  <Heart size={36} strokeWidth={1.3} aria-hidden="true" />
                  <h3>Your Wishlist is Empty</h3>
                  <p>
                    Bookmark silhouettes, handbags, and footwear across the
                    runway to curate your private selection.
                  </p>
                  <button
                    type="button"
                    className="btn-primary-dark"
                    onClick={onClose}
                  >
                    EXPLORE COLLECTIONS
                  </button>
                </div>
              ) : (
                <div className="wishlist-list">
                  {savedProducts.map((product) => {
                    const metaLabel = [product.gender, product.category]
                      .filter(Boolean)
                      .join(" • ");

                    return (
                      <div key={product.id} className="wishlist-item-row">
                        <button
                          type="button"
                          className="wishlist-thumb-btn"
                          onClick={() => onOpenProduct?.(product)}
                        >
                          <img
                            src={product.image}
                            alt={product.name}
                            width={68}
                            height={86}
                            loading="lazy"
                            decoding="async"
                          />
                        </button>

                        <div className="wishlist-item-info">
                          {metaLabel && (
                            <span className="wishlist-cat">{metaLabel}</span>
                          )}
                          <button
                            type="button"
                            className="wishlist-item-title"
                            onClick={() => onOpenProduct?.(product)}
                          >
                            {product.name}
                          </button>
                          <span className="wishlist-item-price">
                            {formatNpr(product.price)}
                          </span>

                          <div className="wishlist-item-actions">
                            <button
                              type="button"
                              className="btn-primary-dark compact"
                              onClick={() => onMoveToBag?.(product)}
                            >
                              <ShoppingBag size={13} aria-hidden="true" />
                              <span>MOVE TO BAG</span>
                            </button>
                            <button
                              type="button"
                              className="remove-item-btn"
                              aria-label={`Remove ${product.name} from wishlist`}
                              onClick={() => onRemove?.(product.id)}
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
import React, { useState, useMemo, useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Search, X, ShoppingBag, ArrowUpRight } from "lucide-react";
import { formatNpr } from "../utils/formatPrice.js";
import {
  extractShades,
  resolveInitialSize,
} from "../utils/productFitAndMedia.js";

const QUICK_KEYWORDS = ["Gown", "Overcoat", "Bag", "Boot", "Tuxedo", "Silk"];

export default function SearchOverlay({
  isOpen,
  onClose,
  products = [],
  onSelectProduct,
  onAddToBag,
}) {
  const [query, setQuery] = useState("");
  const overlayRef = useRef(null);
  const inputRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      return;
    }

    const previousFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 80);

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (query.trim()) {
          setQuery("");
          inputRef.current?.focus();
        } else {
          onClose?.();
        }
        return;
      }

      if (e.key === "Tab" && overlayRef.current) {
        const focusables = Array.from(
          overlayRef.current.querySelectorAll(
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
  }, [isOpen, onClose, query]);

  const activeProducts = useMemo(
    () =>
      (Array.isArray(products) ? products : []).filter(
        (item) => item && item.isActive !== false && item.archived !== true
      ),
    [products]
  );

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return activeProducts.slice(0, 6);
    return activeProducts.filter((p) => {
      const haystack = [
        p.title,
        p.name,
        p.subtitle,
        p.slug,
        p.category,
        p.collection,
        p.description,
        p.composition,
        p.fabric,
        p.material,
        ...(Array.isArray(p.variants)
          ? p.variants.map((v) => v?.colorName)
          : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [activeProducts, query]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="search-overlay-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.12 : 0.22 }}
          onClick={onClose}
        >
          <motion.div
            ref={overlayRef}
            className="search-overlay-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Search SISTERHOOD Catalog"
            initial={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -24 }
            }
            animate={
              prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
            }
            exit={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -20 }
            }
            transition={{ duration: prefersReducedMotion ? 0.12 : 0.28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="container">
              <div className="search-top-bar">
                <div className="search-input-box">
                  <Search
                    size={20}
                    className="search-icon-gold"
                    aria-hidden="true"
                  />
                  <input
                    ref={inputRef}
                    type="search"
                    placeholder="Search by silhouette, fabric, category, or name..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Search SISTERHOOD catalog"
                  />
                  {query && (
                    <button
                      type="button"
                      className="clear-query-btn"
                      onClick={() => {
                        setQuery("");
                        inputRef.current?.focus();
                      }}
                      aria-label="Clear search query"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  className="modal-close-btn light-border"
                  aria-label="Close search"
                  onClick={onClose}
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              <div className="search-quick-tags">
                <span>TRENDING QUERIES:</span>
                {QUICK_KEYWORDS.map((tag) => {
                  const isSelected =
                    query.trim().toLowerCase() === tag.toLowerCase();
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={isSelected}
                      className="quick-tag-chip"
                      onClick={() => {
                        setQuery(tag);
                        inputRef.current?.focus();
                      }}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>

              <div className="search-results-area">
                <div className="search-results-meta" aria-live="polite">
                  <span>
                    {query.trim()
                      ? `${matches.length} ${matches.length === 1 ? "RESULT" : "RESULTS"} FOR "${query.trim()}"`
                      : "FEATURED SISTERHOOD ATELIER SELECTIONS"}
                  </span>
                </div>

                {matches.length === 0 ? (
                  <div className="search-empty-state">
                    <h3>No Matching Creations Found</h3>
                    <p>
                      Try searching for another silhouette such as{" "}
                      <strong>Gown</strong>, <strong>Overcoat</strong>,{" "}
                      <strong>Bag</strong>, or <strong>Boot</strong>.
                    </p>
                    <button
                      type="button"
                      className="btn-primary-gold"
                      onClick={() => {
                        setQuery("");
                        inputRef.current?.focus();
                      }}
                    >
                      SHOW FEATURED PIECES
                    </button>
                  </div>
                ) : (
                  <div className="search-results-grid">
                    {matches.map((item) => {
                      const itemKey = String(
                        item.id || item.slug || item.productId || item._id || ""
                      );
                      const displayTitle =
                        item.title || item.name || "Untitled Piece";
                      const displayPrice = item.priceNpr ?? item.price ?? 0;
                      const primaryImage =
                        item.image ||
                        (Array.isArray(item.images) ? item.images[0] : "") ||
                        "";
                      const metaLabel = [
                        item.category,
                        item.inStock === false ? "Out of Stock" : null,
                      ]
                        .filter(Boolean)
                        .join(" • ");

                      return (
                        <div key={itemKey} className="search-result-card">
                          <button
                            type="button"
                            className="search-result-img-wrap"
                            onClick={() => onSelectProduct?.(item)}
                            aria-label={`View ${displayTitle}`}
                          >
                            <img
                              src={primaryImage}
                              alt={displayTitle}
                              width={68}
                              height={86}
                              loading="lazy"
                              decoding="async"
                            />
                          </button>
                          <div className="search-result-info">
                            {metaLabel && (
                              <span className="result-cat">{metaLabel}</span>
                            )}
                            <h4>
                              <button
                                type="button"
                                onClick={() => onSelectProduct?.(item)}
                              >
                                {displayTitle}
                              </button>
                            </h4>
                            <div className="result-bottom">
                              <span className="result-price">
                                {formatNpr(displayPrice)}
                              </span>
                              <div className="result-btns">
                                <button
                                  type="button"
                                  className="mini-icon-action"
                                  disabled={item.inStock === false}
                                  aria-label={
                                    item.inStock === false
                                      ? `${displayTitle} is out of stock`
                                      : `Add ${displayTitle} to bag`
                                  }
                                  title={
                                    item.inStock === false
                                      ? "Out of Stock"
                                      : "Add to Bag"
                                  }
                                  onClick={() => {
                                    if (item.inStock === false) return;
                                    const initialShade =
                                      extractShades(item)[0]?.name;
                                    onAddToBag?.(item, {
                                      size: resolveInitialSize(item),
                                      colorName: initialShade || undefined,
                                      shade: initialShade || undefined,
                                      image: primaryImage,
                                      quantity: 1,
                                    });
                                  }}
                                >
                                  <ShoppingBag size={14} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  className="mini-icon-action"
                                  aria-label={`Open details for ${displayTitle}`}
                                  title="Open Details"
                                  onClick={() => onSelectProduct?.(item)}
                                >
                                  <ArrowUpRight size={14} aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
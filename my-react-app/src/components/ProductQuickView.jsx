import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  X,
  Heart,
  ShoppingBag,
  Ruler,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
  Layers,
} from "lucide-react";
import { formatNpr } from "../utils/formatPrice.js";
import {
  getSizeGuideForCategory,
  formatMeasure,
  extractSizes,
  resolveInitialSize,
  extractGallery,
  extractShades,
} from "../utils/productFitAndMedia.js";

const SURFACE_BG = "#faf7f2";
const SURFACE_ELEVATED = "#ffffff";
const SURFACE_SOFT = "#f2ede4";
const TEXT_PRIMARY = "#1f1a16";
const TEXT_MUTED = "#595046";
const GOLD_TEXT = "#76521b";
const GOLD_FILL = "#d7ae68";
const GOLD_DARK_TEXT = "#1a1510";
const BORDER_SUBTLE = "rgba(118, 82, 27, 0.24)";

export default function ProductQuickView({
  product,
  onClose,
  onAddToBag,
  onToggleWishlist,
  isWishlisted = false,
  onViewFullDetails,
}) {
  const gallery = useMemo(() => extractGallery(product), [product]);
  const shades = useMemo(() => extractShades(product), [product]);
  const sizes = useMemo(() => extractSizes(product), [product]);
  const sizeGuideRows = useMemo(
    () => getSizeGuideForCategory(product?.category),
    [product?.category]
  );

  const [selectedSize, setSelectedSize] = useState("M");
  const [selectedShade, setSelectedShade] = useState("");
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [showFitGuide, setShowFitGuide] = useState(false);
  const [unit, setUnit] = useState("cm");

  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!product) return;
    setSelectedSize(resolveInitialSize(product));
    setActiveImageIdx(0);
    setShowFitGuide(false);
    const initialShades = extractShades(product);
    setSelectedShade(initialShades[0]?.name || "");
  }, [product]);

  useEffect(() => {
    if (!product) return;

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

      if (e.key === "ArrowRight" && gallery.length > 1) {
        setActiveImageIdx((prev) => (prev + 1) % gallery.length);
        return;
      }

      if (e.key === "ArrowLeft" && gallery.length > 1) {
        setActiveImageIdx(
          (prev) => (prev - 1 + gallery.length) % gallery.length
        );
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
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
  }, [product, onClose, gallery.length]);

  const activeImage = gallery[activeImageIdx] || product?.image || "";
  const displayTitle = product?.title || product?.name || "Untitled Piece";
  const displayPrice = product?.priceNpr ?? product?.price ?? 0;

  const selectedShadeObj =
    shades.find((s) => s.name === selectedShade) || shades[0] || null;
  const variantOutOfStock =
    typeof selectedShadeObj?.stock === "number" && selectedShadeObj.stock <= 0;
  const isOutOfStock = product?.inStock === false || variantOutOfStock;

  const fabricNote =
    product?.fabric ||
    product?.composition ||
    product?.material ||
    "Hand-loomed silk & fine cashmere blend crafted in small Kathmandu Valley batches.";
  const careNote =
    product?.care ||
    "Dry clean recommended or gentle cold hand wash with mild silk/wool detergent; dry flat away from direct sun.";
  const fitNote =
    product?.fitNote ||
    "Relaxed, fluid drape with unhurried movement. Take your usual size for an easy silhouette, or size down for a closer line.";

  const handleSelectShade = useCallback(
    (shadeObj) => {
      setSelectedShade(shadeObj.name);
      if (shadeObj.image) {
        const idx = gallery.indexOf(shadeObj.image);
        if (idx >= 0) {
          setActiveImageIdx(idx);
        }
      }
    },
    [gallery]
  );

  const isFootwear = product?.category === "Footwear";
  const isAccessories = product?.category === "Accessories";
  const metricHeaders = isFootwear
    ? ["Foot (cm)", "Width (cm)", "Fit"]
    : isAccessories
      ? ["Spec", "Craft", "Use"]
      : ["Bust/Chest", "Waist", "Length"];

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.12 : 0.22 }}
          onClick={onClose}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: "var(--z-modal, 1200)",
            backgroundColor: "rgba(20, 16, 12, 0.58)",
            backdropFilter: "blur(5px)",
            display: "grid",
            placeItems: "center",
            padding: "16px",
            overflowY: "auto",
          }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={displayTitle}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 16, scale: 0.98 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.98 }
            }
            transition={{ duration: prefersReducedMotion ? 0.12 : 0.24 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "880px",
              maxHeight: "90dvh",
              overflowY: "auto",
              backgroundColor: SURFACE_BG,
              color: TEXT_PRIMARY,
              border: `1px solid ${BORDER_SUBTLE}`,
              borderRadius: "12px",
              boxShadow: "0 28px 68px rgba(20, 16, 12, 0.3)",
              position: "relative",
            }}
          >
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close quick view"
              style={{
                position: "sticky",
                top: "14px",
                float: "right",
                marginRight: "14px",
                marginTop: "14px",
                zIndex: 4,
                minWidth: "40px",
                minHeight: "40px",
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                border: `1px solid ${BORDER_SUBTLE}`,
                background: SURFACE_ELEVATED,
                color: TEXT_PRIMARY,
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(20, 16, 12, 0.08)",
              }}
            >
              <X size={17} aria-hidden="true" />
            </button>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: "26px",
                padding: "24px",
                clear: "both",
              }}
            >
              <div style={{ display: "grid", gap: "10px", alignContent: "start" }}>
                <div style={{ position: "relative" }}>
                  <img
                    src={activeImage}
                    alt={`${displayTitle} view ${activeImageIdx + 1}`}
                    width={600}
                    height={800}
                    loading="eager"
                    decoding="async"
                    style={{
                      width: "100%",
                      aspectRatio: "3 / 4",
                      objectFit: "cover",
                      borderRadius: "8px",
                      background: SURFACE_SOFT,
                      display: "block",
                    }}
                  />
                  {gallery.length > 1 && (
                    <span
                      style={{
                        position: "absolute",
                        bottom: "10px",
                        right: "10px",
                        padding: "4px 10px",
                        borderRadius: "999px",
                        background: "rgba(250, 247, 242, 0.94)",
                        border: `1px solid ${BORDER_SUBTLE}`,
                        fontSize: "0.72rem",
                        fontWeight: 500,
                        color: TEXT_PRIMARY,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                      }}
                    >
                      <Layers size={12} aria-hidden="true" />
                      <span>
                        {activeImageIdx + 1} / {gallery.length}
                      </span>
                    </span>
                  )}
                </div>

                {gallery.length > 1 && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: `repeat(${Math.min(gallery.length, 5)}, 1fr)`,
                      gap: "8px",
                    }}
                  >
                    {gallery.map((imgUrl, idx) => {
                      const isCurrent = idx === activeImageIdx;
                      return (
                        <button
                          key={`${imgUrl}-${idx}`}
                          type="button"
                          aria-pressed={isCurrent}
                          onClick={() => setActiveImageIdx(idx)}
                          aria-label={`Inspect angle ${idx + 1} of ${displayTitle}`}
                          style={{
                            minHeight: "44px",
                            padding: 0,
                            borderRadius: "6px",
                            overflow: "hidden",
                            border: `1.5px solid ${
                              isCurrent ? GOLD_TEXT : BORDER_SUBTLE
                            }`,
                            background: SURFACE_ELEVATED,
                            cursor: "pointer",
                            opacity: isCurrent ? 1 : 0.76,
                            aspectRatio: "3 / 4",
                          }}
                        >
                          <img
                            src={imgUrl}
                            alt=""
                            width={140}
                            height={186}
                            loading="lazy"
                            decoding="async"
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                              display: "block",
                            }}
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                }}
              >
                <div>
                  <span
                    style={{
                      display: "block",
                      fontSize: "0.72rem",
                      letterSpacing: "0.14em",
                      textTransform: "uppercase",
                      color: GOLD_TEXT,
                      fontWeight: 600,
                      marginBottom: "4px",
                    }}
                  >
                    {product.category || "SISTERHOOD ATELIER"}
                  </span>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: "1.45rem",
                      fontWeight: 600,
                      color: TEXT_PRIMARY,
                    }}
                  >
                    {displayTitle}
                  </h2>
                  <p
                    style={{
                      margin: "6px 0 0",
                      fontSize: "1.08rem",
                      fontWeight: 600,
                      color: GOLD_TEXT,
                    }}
                  >
                    {formatNpr(displayPrice)}
                  </p>
                </div>

                {product.description && (
                  <p
                    style={{
                      margin: 0,
                      fontSize: "0.88rem",
                      lineHeight: 1.58,
                      color: TEXT_MUTED,
                    }}
                  >
                    {product.description}
                  </p>
                )}

                {shades.length > 0 && (
                  <div style={{ display: "grid", gap: "8px" }}>
                    <span
                      style={{
                        fontSize: "0.74rem",
                        fontWeight: 600,
                        letterSpacing: "0.12em",
                        textTransform: "uppercase",
                        color: TEXT_MUTED,
                      }}
                    >
                      Shade:{" "}
                      <strong style={{ color: TEXT_PRIMARY }}>
                        {selectedShade}
                      </strong>
                      {typeof selectedShadeObj?.stock === "number" && (
                        <span style={{ fontWeight: 400, textTransform: "none" }}>
                          {" "}
                          (
                          {selectedShadeObj.stock > 0
                            ? `${selectedShadeObj.stock} in stock`
                            : "Out of stock"}
                          )
                        </span>
                      )}
                    </span>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      {shades.map((s) => {
                        const active = selectedShade === s.name;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => handleSelectShade(s)}
                            style={{
                              minHeight: "40px",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "7px",
                              padding: "7px 11px",
                              borderRadius: "6px",
                              fontSize: "0.78rem",
                              fontWeight: active ? 600 : 500,
                              cursor: "pointer",
                              border: `1px solid ${
                                active ? GOLD_TEXT : BORDER_SUBTLE
                              }`,
                              background: active
                                ? "rgba(215, 174, 104, 0.24)"
                                : SURFACE_ELEVATED,
                              color: TEXT_PRIMARY,
                            }}
                          >
                            {s.swatch && (
                              <span
                                aria-hidden="true"
                                style={{
                                  width: "12px",
                                  height: "12px",
                                  borderRadius: "50%",
                                  backgroundColor: s.swatch,
                                  border: "1px solid rgba(31, 26, 22, 0.3)",
                                  flexShrink: 0,
                                }}
                              />
                            )}
                            <span>{s.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div style={{ display: "grid", gap: "8px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.74rem",
                        fontWeight: 600,
                        letterSpacing: "0.12em",
                        textTransform: "uppercase",
                        color: TEXT_MUTED,
                      }}
                    >
                      Select Size:{" "}
                      <strong style={{ color: TEXT_PRIMARY }}>
                        {selectedSize}
                      </strong>
                    </span>

                    <button
                      type="button"
                      aria-expanded={showFitGuide}
                      onClick={() => setShowFitGuide((prev) => !prev)}
                      style={{
                        minHeight: "40px",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        background: "transparent",
                        border: "none",
                        color: GOLD_TEXT,
                        fontSize: "0.78rem",
                        fontWeight: 600,
                        cursor: "pointer",
                        padding: "0 4px",
                      }}
                    >
                      <Ruler size={14} aria-hidden="true" />
                      <span>Size &amp; Fit Guide</span>
                      {showFitGuide ? (
                        <ChevronUp size={14} aria-hidden="true" />
                      ) : (
                        <ChevronDown size={14} aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {sizes.map((sz) => {
                      const active = selectedSize === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedSize(sz)}
                          style={{
                            minWidth: "44px",
                            minHeight: "40px",
                            height: "40px",
                            padding: "0 12px",
                            borderRadius: "6px",
                            fontSize: "0.8rem",
                            fontWeight: active ? 600 : 500,
                            cursor: "pointer",
                            border: `1px solid ${
                              active ? GOLD_TEXT : BORDER_SUBTLE
                            }`,
                            background: active ? GOLD_FILL : SURFACE_ELEVATED,
                            color: active ? GOLD_DARK_TEXT : TEXT_PRIMARY,
                          }}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>

                  {showFitGuide && (
                    <div
                      style={{
                        marginTop: "4px",
                        padding: "12px",
                        borderRadius: "8px",
                        border: `1px solid ${BORDER_SUBTLE}`,
                        background: SURFACE_ELEVATED,
                        display: "grid",
                        gap: "10px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "0.74rem",
                            fontWeight: 600,
                            letterSpacing: "0.1em",
                            textTransform: "uppercase",
                            color: GOLD_TEXT,
                          }}
                        >
                          Garment Measurements
                        </span>

                        {!isAccessories && (
                          <div style={{ display: "flex", gap: "4px" }}>
                            {["cm", "in"].map((u) => (
                              <button
                                key={u}
                                type="button"
                                aria-pressed={unit === u}
                                onClick={() => setUnit(u)}
                                style={{
                                  minHeight: "36px",
                                  padding: "4px 10px",
                                  borderRadius: "4px",
                                  fontSize: "0.74rem",
                                  fontWeight: 600,
                                  textTransform: "uppercase",
                                  cursor: "pointer",
                                  border: `1px solid ${
                                    unit === u ? GOLD_TEXT : BORDER_SUBTLE
                                  }`,
                                  background:
                                    unit === u ? GOLD_FILL : SURFACE_SOFT,
                                  color:
                                    unit === u ? GOLD_DARK_TEXT : TEXT_MUTED,
                                }}
                              >
                                {u}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div style={{ overflowX: "auto" }}>
                        <table
                          style={{
                            width: "100%",
                            borderCollapse: "collapse",
                            fontSize: "0.76rem",
                          }}
                        >
                          <thead>
                            <tr
                              style={{
                                borderBottom: `1px solid ${BORDER_SUBTLE}`,
                                color: TEXT_MUTED,
                                textAlign: "left",
                              }}
                            >
                              <th scope="col" style={{ padding: "5px 4px" }}>
                                Size
                              </th>
                              <th scope="col" style={{ padding: "5px 4px" }}>
                                {metricHeaders[0]}
                              </th>
                              <th scope="col" style={{ padding: "5px 4px" }}>
                                {metricHeaders[1]}
                              </th>
                              <th scope="col" style={{ padding: "5px 4px" }}>
                                {metricHeaders[2]}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {sizeGuideRows.map((row) => {
                              const isSelected = row.size === selectedSize;
                              const valA = isAccessories
                                ? row.metricA
                                : formatMeasure(row.metricA, unit);
                              const valB = isAccessories
                                ? row.metricB
                                : formatMeasure(row.metricB, unit);
                              const valC =
                                isFootwear || isAccessories
                                  ? row.metricC
                                  : formatMeasure(row.metricC, unit);

                              return (
                                <tr
                                  key={row.size}
                                  style={{
                                    borderBottom:
                                      "1px solid rgba(118, 82, 27, 0.14)",
                                    color: isSelected
                                      ? GOLD_TEXT
                                      : TEXT_PRIMARY,
                                    fontWeight: isSelected ? 600 : 400,
                                  }}
                                >
                                  <td style={{ padding: "5px 4px" }}>
                                    {row.size}
                                  </td>
                                  <td style={{ padding: "5px 4px" }}>{valA}</td>
                                  <td style={{ padding: "5px 4px" }}>{valB}</td>
                                  <td style={{ padding: "5px 4px" }}>{valC}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <p
                        style={{
                          margin: 0,
                          fontSize: "0.76rem",
                          color: TEXT_MUTED,
                          lineHeight: 1.48,
                        }}
                      >
                        {fitNote}
                      </p>
                    </div>
                  )}
                </div>

                <div
                  style={{
                    padding: "12px",
                    borderRadius: "8px",
                    border: `1px solid ${BORDER_SUBTLE}`,
                    background: SURFACE_ELEVATED,
                    display: "grid",
                    gap: "6px",
                    fontSize: "0.78rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      color: GOLD_TEXT,
                      fontWeight: 600,
                      fontSize: "0.72rem",
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                    }}
                  >
                    <Sparkles size={13} aria-hidden="true" />
                    <span>Fabric &amp; Atelier Care</span>
                  </div>
                  <p
                    style={{ margin: 0, color: TEXT_PRIMARY, lineHeight: 1.48 }}
                  >
                    <strong>Weave:</strong> {fabricNote}
                  </p>
                  <p style={{ margin: 0, color: TEXT_MUTED, lineHeight: 1.48 }}>
                    <strong>Care:</strong> {careNote}
                  </p>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    marginTop: "4px",
                  }}
                >
                  <motion.button
                    type="button"
                    disabled={isOutOfStock}
                    whileTap={
                      prefersReducedMotion || isOutOfStock
                        ? undefined
                        : { scale: 0.98 }
                    }
                    onClick={() => {
                      if (isOutOfStock) return;
                      onAddToBag?.(product, {
                        size: selectedSize,
                        colorName: selectedShade || undefined,
                        shade: selectedShade || undefined,
                        image: activeImage,
                        quantity: 1,
                      });
                      onClose?.();
                    }}
                    style={{
                      flex: 1,
                      minHeight: "42px",
                      padding: "11px 16px",
                      borderRadius: "6px",
                      border: "none",
                      background: GOLD_FILL,
                      color: GOLD_DARK_TEXT,
                      fontWeight: 600,
                      fontSize: "0.8rem",
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      cursor: isOutOfStock ? "not-allowed" : "pointer",
                      opacity: isOutOfStock ? 0.6 : 1,
                    }}
                  >
                    <ShoppingBag size={15} aria-hidden="true" />
                    <span>{isOutOfStock ? "Out of Stock" : "Add to Bag"}</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                    onClick={() => onToggleWishlist?.(product)}
                    aria-label={
                      isWishlisted ? "Remove from wishlist" : "Save to wishlist"
                    }
                    aria-pressed={Boolean(isWishlisted)}
                    style={{
                      minWidth: "42px",
                      minHeight: "42px",
                      width: "42px",
                      height: "42px",
                      borderRadius: "6px",
                      border: `1px solid ${
                        isWishlisted ? GOLD_TEXT : BORDER_SUBTLE
                      }`,
                      background: SURFACE_ELEVATED,
                      color: isWishlisted ? GOLD_TEXT : TEXT_PRIMARY,
                      display: "grid",
                      placeItems: "center",
                      cursor: "pointer",
                      flexShrink: 0,
                    }}
                  >
                    <Heart
                      size={17}
                      fill={isWishlisted ? GOLD_FILL : "none"}
                      aria-hidden="true"
                    />
                  </motion.button>
                </div>

                {onViewFullDetails && (
                  <button
                    type="button"
                    onClick={() => onViewFullDetails(product)}
                    style={{
                      minHeight: "40px",
                      background: "transparent",
                      border: "none",
                      color: TEXT_MUTED,
                      fontSize: "0.78rem",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      cursor: "pointer",
                      padding: "2px 0",
                      alignSelf: "flex-start",
                    }}
                  >
                    <span>View full atelier piece page</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
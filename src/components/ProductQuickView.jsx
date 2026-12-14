import React, { useState, useEffect, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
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

const SIZES = ["XS", "S", "M", "L", "XL"];

const FIT_MEASUREMENTS_CM = [
  { size: "XS", chest: "81", waist: "64", length: "114" },
  { size: "S", chest: "86", waist: "69", length: "116" },
  { size: "M", chest: "91", waist: "74", length: "118" },
  { size: "L", chest: "97", waist: "80", length: "120" },
  { size: "XL", chest: "103", waist: "86", length: "122" },
];

const SURFACE_BG = "#faf7f2";
const SURFACE_ELEVATED = "#ffffff";
const SURFACE_SOFT = "#f2ede4";
const TEXT_PRIMARY = "#1f1a16";
const TEXT_MUTED = "#5e554b";
const GOLD_TEXT = "#8f6728";
const GOLD_FILL = "#d7ae68";
const GOLD_DARK_TEXT = "#1a1510";
const BORDER_SUBTLE = "rgba(143, 103, 40, 0.24)";

function formatMeasure(cmValue, unit) {
  const num = Number(cmValue);
  if (Number.isNaN(num)) return cmValue;
  if (unit === "in") {
    return `${(num / 2.54).toFixed(1)}"`;
  }
  return `${num} cm`;
}

function extractGallery(product) {
  if (!product) return [];
  const raw = [
    product.image,
    ...(Array.isArray(product.images) ? product.images : []),
    ...(Array.isArray(product.gallery) ? product.gallery : []),
    ...(Array.isArray(product.angles) ? product.angles : []),
  ]
    .map((entry) => (typeof entry === "string" ? entry : entry?.url || entry?.src))
    .filter(Boolean);

  return [...new Set(raw)];
}

function extractShades(product) {
  if (!product) return [];
  const list = product.colors || product.shades || product.variants || [];
  if (!Array.isArray(list)) return [];
  return list
    .map((item, idx) => {
      if (typeof item === "string") {
        return { id: `${item}-${idx}`, name: item, swatch: null, image: null };
      }
      return {
        id: item.id || item.name || `shade-${idx}`,
        name: item.name || item.label || `Shade ${idx + 1}`,
        swatch: item.hex || item.color || null,
        image: item.image || item.url || null,
      };
    })
    .filter((s) => Boolean(s.name));
}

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

  const [selectedSize, setSelectedSize] = useState("M");
  const [selectedShade, setSelectedShade] = useState("");
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [showFitGuide, setShowFitGuide] = useState(false);
  const [unit, setUnit] = useState("cm"); // 'cm' | 'in'

  useEffect(() => {
    if (!product) return;
    setSelectedSize(product.defaultSize || "M");
    setActiveImageIdx(0);
    setShowFitGuide(false);
    const initialShades = extractShades(product);
    setSelectedShade(initialShades[0]?.name || "");
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose?.();
      } else if (e.key === "ArrowRight" && gallery.length > 1) {
        setActiveImageIdx((prev) => (prev + 1) % gallery.length);
      } else if (e.key === "ArrowLeft" && gallery.length > 1) {
        setActiveImageIdx(
          (prev) => (prev - 1 + gallery.length) % gallery.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [product, onClose, gallery.length]);

  const activeImage = gallery[activeImageIdx] || product?.image || "";
  const fabricNote =
    product?.fabric ||
    product?.material ||
    "Hand-loomed silk & fine cashmere blend crafted in small Kathmandu Valley batches.";
  const careNote =
    product?.care ||
    "Dry clean recommended or gentle cold hand wash with mild silk/wool detergent; dry flat away from direct sun.";
  const fitNote =
    product?.fitNote ||
    "Relaxed, fluid drape with unhurried movement. Take your usual size for an easy silhouette, or size down for a closer line.";

  const handleSelectShade = (shadeObj) => {
    setSelectedShade(shadeObj.name);
    if (shadeObj.image) {
      const idx = gallery.indexOf(shadeObj.image);
      if (idx >= 0) {
        setActiveImageIdx(idx);
      }
    }
  };

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1350,
            backgroundColor: "rgba(20, 16, 12, 0.55)",
            backdropFilter: "blur(4px)",
            display: "grid",
            placeItems: "center",
            padding: "16px",
            overflowY: "auto",
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={product.name}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "860px",
              maxHeight: "90dvh",
              overflowY: "auto",
              backgroundColor: SURFACE_BG,
              color: TEXT_PRIMARY,
              border: `1px solid ${BORDER_SUBTLE}`,
              borderRadius: "10px",
              boxShadow: "0 24px 60px rgba(20, 16, 12, 0.28)",
              position: "relative",
            }}
          >
            <button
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
                width: "34px",
                height: "34px",
                borderRadius: "50%",
                border: `1px solid ${BORDER_SUBTLE}`,
                background: SURFACE_ELEVATED,
                color: TEXT_PRIMARY,
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
              }}
            >
              <X size={17} />
            </button>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
                gap: "24px",
                padding: "24px",
                clear: "both",
              }}
            >
              {/* Left Column: Main Preview + Angle Thumbnails */}
              <div style={{ display: "grid", gap: "10px", alignContent: "start" }}>
                <div style={{ position: "relative" }}>
                  <img
                    src={activeImage}
                    alt={`${product.name} view ${activeImageIdx + 1}`}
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
                        padding: "4px 9px",
                        borderRadius: "999px",
                        background: "rgba(250, 247, 242, 0.92)",
                        border: `1px solid ${BORDER_SUBTLE}`,
                        fontSize: "0.7rem",
                        color: TEXT_PRIMARY,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                      }}
                    >
                      <Layers size={12} />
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
                          onClick={() => setActiveImageIdx(idx)}
                          aria-label={`Inspect angle ${idx + 1} of ${product.name}`}
                          style={{
                            padding: 0,
                            borderRadius: "6px",
                            overflow: "hidden",
                            border: `1.5px solid ${
                              isCurrent ? GOLD_TEXT : BORDER_SUBTLE
                            }`,
                            background: SURFACE_ELEVATED,
                            cursor: "pointer",
                            opacity: isCurrent ? 1 : 0.75,
                            aspectRatio: "3 / 4",
                          }}
                        >
                          <img
                            src={imgUrl}
                            alt=""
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

              {/* Right Column: Details, Shade, Size & Fit, Care, Actions */}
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
                      fontSize: "0.7rem",
                      letterSpacing: "0.14em",
                      textTransform: "uppercase",
                      color: GOLD_TEXT,
                      fontWeight: 600,
                      marginBottom: "4px",
                    }}
                  >
                    {[product.category, product.gender]
                      .filter(Boolean)
                      .join(" • ") || "SISTERHOOD ATELIER"}
                  </span>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: "1.4rem",
                      fontWeight: 600,
                      color: TEXT_PRIMARY,
                    }}
                  >
                    {product.name}
                  </h2>
                  <p
                    style={{
                      margin: "6px 0 0",
                      fontSize: "1.05rem",
                      fontWeight: 600,
                      color: GOLD_TEXT,
                    }}
                  >
                    {formatNpr(product.price)}
                  </p>
                </div>

                {product.description && (
                  <p
                    style={{
                      margin: 0,
                      fontSize: "0.86rem",
                      lineHeight: 1.55,
                      color: TEXT_MUTED,
                    }}
                  >
                    {product.description}
                  </p>
                )}

                {/* Optional Color / Shade Selector */}
                {shades.length > 0 && (
                  <div style={{ display: "grid", gap: "8px" }}>
                    <span
                      style={{
                        fontSize: "0.72rem",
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
                    </span>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      {shades.map((s) => {
                        const active = selectedShade === s.name;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => handleSelectShade(s)}
                            style={{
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
                                ? "rgba(215, 174, 104, 0.22)"
                                : SURFACE_ELEVATED,
                              color: TEXT_PRIMARY,
                            }}
                          >
                            {s.swatch && (
                              <span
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

                {/* Size Selector + Expandable Fit Guide */}
                <div style={{ display: "grid", gap: "8px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.72rem",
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
                      onClick={() => setShowFitGuide((prev) => !prev)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        background: "transparent",
                        border: "none",
                        color: GOLD_TEXT,
                        fontSize: "0.76rem",
                        fontWeight: 600,
                        cursor: "pointer",
                        padding: 0,
                      }}
                    >
                      <Ruler size={14} />
                      <span>Size &amp; Fit Guide</span>
                      {showFitGuide ? (
                        <ChevronUp size={14} />
                      ) : (
                        <ChevronDown size={14} />
                      )}
                    </button>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {SIZES.map((sz) => {
                      const active = selectedSize === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setSelectedSize(sz)}
                          style={{
                            minWidth: "44px",
                            height: "36px",
                            padding: "0 10px",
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
                            fontSize: "0.72rem",
                            fontWeight: 600,
                            letterSpacing: "0.1em",
                            textTransform: "uppercase",
                            color: GOLD_TEXT,
                          }}
                        >
                          Garment Measurements
                        </span>

                        <div style={{ display: "flex", gap: "4px" }}>
                          {["cm", "in"].map((u) => (
                            <button
                              key={u}
                              type="button"
                              onClick={() => setUnit(u)}
                              style={{
                                padding: "3px 8px",
                                borderRadius: "4px",
                                fontSize: "0.7rem",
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
                      </div>

                      <div style={{ overflowX: "auto" }}>
                        <table
                          style={{
                            width: "100%",
                            borderCollapse: "collapse",
                            fontSize: "0.75rem",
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
                              <th style={{ padding: "5px 4px" }}>Size</th>
                              <th style={{ padding: "5px 4px" }}>Bust/Chest</th>
                              <th style={{ padding: "5px 4px" }}>Waist</th>
                              <th style={{ padding: "5px 4px" }}>Length</th>
                            </tr>
                          </thead>
                          <tbody>
                            {FIT_MEASUREMENTS_CM.map((row) => {
                              const isSelected = row.size === selectedSize;
                              return (
                                <tr
                                  key={row.size}
                                  style={{
                                    borderBottom:
                                      "1px solid rgba(143, 103, 40, 0.12)",
                                    color: isSelected
                                      ? GOLD_TEXT
                                      : TEXT_PRIMARY,
                                    fontWeight: isSelected ? 600 : 400,
                                  }}
                                >
                                  <td style={{ padding: "5px 4px" }}>
                                    {row.size}
                                  </td>
                                  <td style={{ padding: "5px 4px" }}>
                                    {formatMeasure(row.chest, unit)}
                                  </td>
                                  <td style={{ padding: "5px 4px" }}>
                                    {formatMeasure(row.waist, unit)}
                                  </td>
                                  <td style={{ padding: "5px 4px" }}>
                                    {formatMeasure(row.length, unit)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <p
                        style={{
                          margin: 0,
                          fontSize: "0.74rem",
                          color: TEXT_MUTED,
                          lineHeight: 1.45,
                        }}
                      >
                        {fitNote}
                      </p>
                    </div>
                  )}
                </div>

                {/* Fabric & Care Notes */}
                <div
                  style={{
                    padding: "12px",
                    borderRadius: "8px",
                    border: `1px solid ${BORDER_SUBTLE}`,
                    background: SURFACE_ELEVATED,
                    display: "grid",
                    gap: "6px",
                    fontSize: "0.76rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      color: GOLD_TEXT,
                      fontWeight: 600,
                      fontSize: "0.7rem",
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                    }}
                  >
                    <Sparkles size={13} />
                    <span>Fabric &amp; Atelier Care</span>
                  </div>
                  <p
                    style={{ margin: 0, color: TEXT_PRIMARY, lineHeight: 1.45 }}
                  >
                    <strong>Weave:</strong> {fabricNote}
                  </p>
                  <p style={{ margin: 0, color: TEXT_MUTED, lineHeight: 1.45 }}>
                    <strong>Care:</strong> {careNote}
                  </p>
                </div>

                {/* Primary Actions */}
                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    marginTop: "4px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onAddToBag?.(product, {
                        size: selectedSize,
                        shade: selectedShade || undefined,
                        image: activeImage,
                        quantity: 1,
                      });
                      onClose?.();
                    }}
                    style={{
                      flex: 1,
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
                      cursor: "pointer",
                    }}
                  >
                    <ShoppingBag size={15} />
                    <span>Add to Bag</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleWishlist?.(product)}
                    aria-label={
                      isWishlisted ? "Remove from wishlist" : "Save to wishlist"
                    }
                    style={{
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
                    />
                  </button>
                </div>

                {onViewFullDetails && (
                  <button
                    type="button"
                    onClick={() => onViewFullDetails(product)}
                    style={{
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
                    <ArrowUpRight size={14} />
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
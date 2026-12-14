import React, { useState, useEffect, useMemo } from "react";
import {
  ArrowLeft,
  Heart,
  ShoppingBag,
  Ruler,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Eye,
  Truck,
  ShieldCheck,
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

export default function ProductDetails({
  product,
  relatedProducts = [],
  onBack,
  onOpenProduct,
  onQuickView,
  onAddToBag,
  onToggleWishlist,
  isWishlisted = false,
  isProductWishlisted,
}) {
  const gallery = useMemo(() => extractGallery(product), [product]);
  const shades = useMemo(() => extractShades(product), [product]);

  const [selectedSize, setSelectedSize] = useState("M");
  const [selectedShade, setSelectedShade] = useState("");
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [showFitGuide, setShowFitGuide] = useState(true);
  const [unit, setUnit] = useState("cm"); // 'cm' | 'in'

  useEffect(() => {
    if (!product) return;
    setSelectedSize(product.defaultSize || "M");
    setActiveImageIdx(0);
    const initialShades = extractShades(product);
    setSelectedShade(initialShades[0]?.name || "");
  }, [product]);

  if (!product) return null;

  const activeImage = gallery[activeImageIdx] || product.image || "";
  const fabricNote =
    product.fabric ||
    product.material ||
    "Hand-loomed silk & fine cashmere blend woven in small batches for breathable structure and soft drape.";
  const careNote =
    product.care ||
    "Dry clean or cold hand wash gently with mild wool/silk wash; reshape while damp and dry flat out of direct sunlight.";
  const fitNote =
    product.fitNote ||
    "Designed with an unhurried, quiet-luxury drape. Choose your standard size for natural ease or size down for closer tailoring.";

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
    <section
      className="product-details-page"
      style={{
        padding: "36px 0 64px",
        color: TEXT_PRIMARY,
      }}
    >
      <div className="container">
        <button
          type="button"
          onClick={() => onBack?.()}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            background: SURFACE_ELEVATED,
            border: `1px solid ${BORDER_SUBTLE}`,
            color: TEXT_PRIMARY,
            padding: "8px 14px",
            borderRadius: "999px",
            fontSize: "0.78rem",
            fontWeight: 500,
            cursor: "pointer",
            marginBottom: "24px",
          }}
        >
          <ArrowLeft size={15} />
          <span>Back to Collections</span>
        </button>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
            gap: "32px",
            alignItems: "start",
          }}
        >
          {/* Left Column: Main Image + Thumbnails */}
          <div style={{ display: "grid", gap: "12px" }}>
            <img
              src={activeImage}
              alt={`${product.name} view ${activeImageIdx + 1}`}
              style={{
                width: "100%",
                aspectRatio: "3 / 4",
                objectFit: "cover",
                borderRadius: "10px",
                background: SURFACE_SOFT,
                display: "block",
              }}
            />

            {gallery.length > 1 && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${Math.min(gallery.length, 5)}, 1fr)`,
                  gap: "10px",
                }}
              >
                {gallery.map((imgUrl, idx) => {
                  const isCurrent = idx === activeImageIdx;
                  return (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      aria-label={`View image ${idx + 1} of ${product.name}`}
                      style={{
                        padding: 0,
                        borderRadius: "8px",
                        overflow: "hidden",
                        border: `1.5px solid ${
                          isCurrent ? GOLD_TEXT : BORDER_SUBTLE
                        }`,
                        background: SURFACE_ELEVATED,
                        cursor: "pointer",
                        opacity: isCurrent ? 1 : 0.78,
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

          {/* Right Column: Info, Shade, Size & Fit, Care, Actions */}
          <div style={{ display: "grid", gap: "18px" }}>
            <div>
              <span
                style={{
                  display: "block",
                  fontSize: "0.72rem",
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: GOLD_TEXT,
                  fontWeight: 600,
                  marginBottom: "6px",
                }}
              >
                {[product.category, product.gender]
                  .filter(Boolean)
                  .join(" • ") || "SISTERHOOD ATELIER"}
              </span>
              <h1
                style={{
                  margin: 0,
                  fontSize: "1.8rem",
                  fontWeight: 600,
                  color: TEXT_PRIMARY,
                }}
              >
                {product.name}
              </h1>
              <p
                style={{
                  margin: "8px 0 0",
                  fontSize: "1.2rem",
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
                  fontSize: "0.92rem",
                  lineHeight: 1.65,
                  color: TEXT_MUTED,
                }}
              >
                {product.description}
              </p>
            )}

            {/* Optional Shade Selector */}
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
                  <strong style={{ color: TEXT_PRIMARY }}>{selectedShade}</strong>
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
                          padding: "7px 12px",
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

            {/* Size Selection */}
            <div style={{ display: "grid", gap: "10px" }}>
              <span
                style={{
                  fontSize: "0.74rem",
                  fontWeight: 600,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: TEXT_MUTED,
                }}
              >
                Size:{" "}
                <strong style={{ color: TEXT_PRIMARY }}>{selectedSize}</strong>
              </span>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {SIZES.map((sz) => {
                  const active = selectedSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      style={{
                        minWidth: "48px",
                        height: "38px",
                        padding: "0 12px",
                        borderRadius: "6px",
                        fontSize: "0.82rem",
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
            </div>

            {/* Add to Bag & Wishlist */}
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                onClick={() =>
                  onAddToBag?.(product, {
                    size: selectedSize,
                    shade: selectedShade || undefined,
                    image: activeImage,
                    quantity: 1,
                  })
                }
                style={{
                  flex: 1,
                  padding: "12px 18px",
                  borderRadius: "6px",
                  border: "none",
                  background: GOLD_FILL,
                  color: GOLD_DARK_TEXT,
                  fontWeight: 600,
                  fontSize: "0.82rem",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  cursor: "pointer",
                }}
              >
                <ShoppingBag size={16} />
                <span>Add to Bag</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist?.(product)}
                aria-label={
                  isWishlisted ? "Remove from wishlist" : "Save to wishlist"
                }
                style={{
                  padding: "0 16px",
                  borderRadius: "6px",
                  border: `1px solid ${
                    isWishlisted ? GOLD_TEXT : BORDER_SUBTLE
                  }`,
                  background: SURFACE_ELEVATED,
                  color: isWishlisted ? GOLD_TEXT : TEXT_PRIMARY,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "0.8rem",
                  cursor: "pointer",
                }}
              >
                <Heart
                  size={16}
                  fill={isWishlisted ? GOLD_FILL : "none"}
                />
                <span>{isWishlisted ? "Saved" : "Save"}</span>
              </button>
            </div>

            {/* Expandable Size & Fit Guide */}
            <div
              style={{
                border: `1px solid ${BORDER_SUBTLE}`,
                borderRadius: "8px",
                background: SURFACE_ELEVATED,
                overflow: "hidden",
              }}
            >
              <button
                type="button"
                onClick={() => setShowFitGuide((prev) => !prev)}
                aria-expanded={showFitGuide}
                style={{
                  width: "100%",
                  padding: "12px 14px",
                  background: "transparent",
                  border: "none",
                  color: TEXT_PRIMARY,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  cursor: "pointer",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "7px",
                    color: GOLD_TEXT,
                  }}
                >
                  <Ruler size={15} />
                  <span>Size &amp; Fit Guide</span>
                </span>
                {showFitGuide ? (
                  <ChevronUp size={16} />
                ) : (
                  <ChevronDown size={16} />
                )}
              </button>

              {showFitGuide && (
                <div
                  style={{
                    padding: "0 14px 14px",
                    display: "grid",
                    gap: "10px",
                    borderTop: "1px solid rgba(143, 103, 40, 0.14)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingTop: "10px",
                    }}
                  >
                    <span style={{ fontSize: "0.75rem", color: TEXT_MUTED }}>
                      Unit Toggle
                    </span>
                    <div style={{ display: "flex", gap: "4px" }}>
                      {["cm", "in"].map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setUnit(u)}
                          style={{
                            padding: "4px 9px",
                            borderRadius: "4px",
                            fontSize: "0.72rem",
                            fontWeight: 600,
                            textTransform: "uppercase",
                            cursor: "pointer",
                            border: `1px solid ${
                              unit === u ? GOLD_TEXT : BORDER_SUBTLE
                            }`,
                            background:
                              unit === u ? GOLD_FILL : SURFACE_SOFT,
                            color: unit === u ? GOLD_DARK_TEXT : TEXT_MUTED,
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
                        fontSize: "0.78rem",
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
                          <th style={{ padding: "6px 4px" }}>Size</th>
                          <th style={{ padding: "6px 4px" }}>Bust / Chest</th>
                          <th style={{ padding: "6px 4px" }}>Waist</th>
                          <th style={{ padding: "6px 4px" }}>Length</th>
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
                              <td style={{ padding: "6px 4px" }}>{row.size}</td>
                              <td style={{ padding: "6px 4px" }}>
                                {formatMeasure(row.chest, unit)}
                              </td>
                              <td style={{ padding: "6px 4px" }}>
                                {formatMeasure(row.waist, unit)}
                              </td>
                              <td style={{ padding: "6px 4px" }}>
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
                      fontSize: "0.78rem",
                      color: TEXT_MUTED,
                      lineHeight: 1.5,
                    }}
                  >
                    {fitNote}
                  </p>
                </div>
              )}
            </div>

            {/* Fabric & Care Details */}
            <div
              style={{
                padding: "14px",
                borderRadius: "8px",
                border: `1px solid ${BORDER_SUBTLE}`,
                background: SURFACE_ELEVATED,
                display: "grid",
                gap: "8px",
                fontSize: "0.82rem",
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
                <Sparkles size={14} />
                <span>Fabric &amp; Care Details</span>
              </div>
              <p style={{ margin: 0, color: TEXT_PRIMARY, lineHeight: 1.5 }}>
                <strong>Material &amp; Weave:</strong> {fabricNote}
              </p>
              <p style={{ margin: 0, color: TEXT_MUTED, lineHeight: 1.5 }}>
                <strong>Atelier Care:</strong> {careNote}
              </p>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "14px",
                  paddingTop: "4px",
                  fontSize: "0.75rem",
                  color: TEXT_MUTED,
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <Truck size={13} />
                  <span>Valley &amp; Nationwide Nepal Dispatch</span>
                </span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <ShieldCheck size={13} />
                  <span>Small-Batch Craftsmanship</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Related Pieces */}
        {relatedProducts.length > 0 && (
          <div style={{ marginTop: "56px" }}>
            <h2
              style={{
                margin: "0 0 20px",
                fontSize: "1.2rem",
                fontWeight: 600,
                color: TEXT_PRIMARY,
              }}
            >
              Companion Pieces
            </h2>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
                gap: "18px",
              }}
            >
              {relatedProducts.map((rel) => {
                const saved = isProductWishlisted?.(rel.id) ?? false;
                return (
                  <div
                    key={rel.id}
                    style={{
                      border: `1px solid ${BORDER_SUBTLE}`,
                      borderRadius: "8px",
                      overflow: "hidden",
                      background: SURFACE_ELEVATED,
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <img
                      src={rel.image}
                      alt={rel.name}
                      onClick={() => onOpenProduct?.(rel)}
                      style={{
                        width: "100%",
                        aspectRatio: "3 / 4",
                        objectFit: "cover",
                        cursor: "pointer",
                      }}
                    />
                    <div
                      style={{
                        padding: "12px",
                        display: "grid",
                        gap: "6px",
                        flex: 1,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => onOpenProduct?.(rel)}
                        style={{
                          background: "transparent",
                          border: "none",
                          padding: 0,
                          textAlign: "left",
                          color: TEXT_PRIMARY,
                          fontSize: "0.9rem",
                          fontWeight: 500,
                          cursor: "pointer",
                        }}
                      >
                        {rel.name}
                      </button>
                      <span
                        style={{
                          fontSize: "0.84rem",
                          color: GOLD_TEXT,
                          fontWeight: 600,
                        }}
                      >
                        {formatNpr(rel.price)}
                      </span>
                      <div
                        style={{
                          display: "flex",
                          gap: "8px",
                          marginTop: "auto",
                          paddingTop: "6px",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => onQuickView?.(rel)}
                          aria-label={`Quick view ${rel.name}`}
                          style={{
                            flex: 1,
                            padding: "7px 8px",
                            borderRadius: "5px",
                            border: `1px solid ${BORDER_SUBTLE}`,
                            background: SURFACE_SOFT,
                            color: TEXT_PRIMARY,
                            fontSize: "0.74rem",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "4px",
                            cursor: "pointer",
                          }}
                        >
                          <Eye size={13} />
                          <span>Quick View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleWishlist?.(rel)}
                          aria-label={`Save ${rel.name}`}
                          style={{
                            width: "32px",
                            borderRadius: "5px",
                            border: `1px solid ${BORDER_SUBTLE}`,
                            background: SURFACE_SOFT,
                            color: saved ? GOLD_TEXT : TEXT_PRIMARY,
                            display: "grid",
                            placeItems: "center",
                            cursor: "pointer",
                          }}
                        >
                          <Heart
                            size={14}
                            fill={saved ? GOLD_FILL : "none"}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
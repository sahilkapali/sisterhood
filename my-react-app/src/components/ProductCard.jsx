import React, { useState, useMemo, useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Heart, Eye, ShoppingBag } from "lucide-react";
import { formatNpr } from "../utils/formatPrice.js";
import {
  extractShades,
  resolveInitialSize,
} from "../utils/productFitAndMedia.js";

function safeShades(product) {
  try {
    const result = extractShades(product);
    if (Array.isArray(result)) return result;
  } catch {
    // Fall back to raw variants if helper throws.
  }

  if (!Array.isArray(product?.variants)) return [];
  return product.variants.map((variant, idx) => ({
    id: variant?._id || variant?.id || idx,
    name: variant?.colorName || variant?.name || `Edition ${idx + 1}`,
    swatch: variant?.hex || variant?.color || "#d7ae68",
    stock: typeof variant?.stock === "number" ? variant.stock : undefined,
    image: variant?.image || "",
  }));
}

function safeInitialSize(product) {
  try {
    const size = resolveInitialSize(product);
    if (size) return size;
  } catch {
    // Fall back to standard size if helper throws.
  }
  return "M";
}

export default function ProductCard({
  product,
  onOpenProduct,
  onQuickView,
  onAddToBag,
  onToggleWishlist,
  isWishlisted = false,
  showWishlist = true,
}) {
  const prefersReducedMotion = useReducedMotion();
  const shades = useMemo(() => safeShades(product), [product]);
  const [selectedShade, setSelectedShade] = useState(
    () => shades[0]?.name || ""
  );

  useEffect(() => {
    if (shades.length === 0) {
      setSelectedShade("");
      return;
    }
    if (!shades.some((s) => s.name === selectedShade)) {
      setSelectedShade(shades[0].name);
    }
  }, [shades, selectedShade]);

  if (!product) return null;

  const displayTitle = product.title || product.name || "Untitled Piece";
  const displayPrice = product.priceNpr ?? product.price ?? 0;
  const activeShadeObj =
    shades.find((s) => s.name === selectedShade) || shades[0] || null;
  const displayImage =
    activeShadeObj?.image ||
    product.image ||
    (Array.isArray(product.images) ? product.images[0] : "") ||
    "";

  const variantOutOfStock =
    typeof activeShadeObj?.stock === "number" && activeShadeObj.stock <= 0;
  const isOutOfStock = product.inStock === false || variantOutOfStock;
  const canWishlist = showWishlist && typeof onToggleWishlist === "function";

  const handleQuickAdd = (e) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    onAddToBag?.(product, {
      size: safeInitialSize(product),
      colorName: selectedShade || undefined,
      shade: selectedShade || undefined,
      image: displayImage,
      quantity: 1,
    });
  };

  return (
    <motion.article
      layout={!prefersReducedMotion}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0.1 : 0.25 }}
      className="product-card-3d"
    >
      <div className="product-media-box">
        {(product.isNew ||
          product.isNewArrival ||
          product.isBestSeller ||
          isOutOfStock) && (
          <div className="product-badges">
            {(product.isNew || product.isNewArrival) && (
              <span className="badge-pill badge-new">New</span>
            )}
            {product.isBestSeller && (
              <span className="badge-pill badge-bestseller">Signature</span>
            )}
            {isOutOfStock && (
              <span className="badge-pill badge-soldout">Out of Stock</span>
            )}
          </div>
        )}

        {canWishlist && (
          <button
            type="button"
            className={`wishlist-float-btn ${isWishlisted ? "is-saved" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product);
            }}
            aria-label={
              isWishlisted
                ? `Remove ${displayTitle} from wishlist`
                : `Save ${displayTitle} to wishlist`
            }
            aria-pressed={Boolean(isWishlisted)}
          >
            <Heart
              size={15}
              fill={isWishlisted ? "currentColor" : "none"}
              aria-hidden="true"
            />
          </button>
        )}

        <button
          type="button"
          className="product-image-trigger"
          onClick={() => onOpenProduct?.(product)}
          aria-label={`View details for ${displayTitle}`}
        >
          {displayImage && (
            <img
              src={displayImage}
              alt={displayTitle}
              width={400}
              height={500}
              loading="lazy"
              decoding="async"
              className="img-cover"
            />
          )}
        </button>

        <div className="product-hover-bar">
          <button
            type="button"
            className="card-action-btn"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView?.(product);
            }}
          >
            <Eye size={14} aria-hidden="true" />
            <span>Quick View</span>
          </button>
          <button
            type="button"
            className="card-action-btn primary"
            disabled={isOutOfStock}
            onClick={handleQuickAdd}
          >
            <ShoppingBag size={14} aria-hidden="true" />
            <span>{isOutOfStock ? "Sold Out" : "Add to Bag"}</span>
          </button>
        </div>
      </div>

      <div className="product-card-body">
        <div className="product-meta-top">
          <span>{product.category || ""}</span>
          <span className="product-price">{formatNpr(displayPrice)}</span>
        </div>

        <h3 className="product-title">
          <button type="button" onClick={() => onOpenProduct?.(product)}>
            {displayTitle}
          </button>
        </h3>

        {shades.length > 0 && (
          <div
            className="product-swatches"
            role="group"
            aria-label={`Available shades for ${displayTitle}`}
          >
            {shades.map((shade, idx) => {
              const active = selectedShade === shade.name;
              return (
                <button
                  key={shade.id ?? `${shade.name}-${idx}`}
                  type="button"
                  className={`swatch-dot ${active ? "is-active" : ""}`}
                  style={{
                    backgroundColor: shade.swatch || "#d7ae68",
                  }}
                  title={shade.name}
                  aria-label={`Select shade ${shade.name}`}
                  aria-pressed={active}
                  onClick={() => setSelectedShade(shade.name)}
                />
              );
            })}
          </div>
        )}
      </div>
    </motion.article>
  );
}
import React, { useState, useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Heart, Eye, ShoppingBag } from "lucide-react";
import { formatNpr } from "../utils/formatPrice.js";
import {
  extractShades,
  resolveInitialSize,
} from "../utils/productFitAndMedia.js";

export default function ProductCard({
  product,
  onOpenProduct,
  onQuickView,
  onAddToBag,
  onToggleWishlist,
  isWishlisted = false,
}) {
  const prefersReducedMotion = useReducedMotion();
  const shades = useMemo(() => extractShades(product), [product]);
  const [selectedShade, setSelectedShade] = useState(
    () => shades[0]?.name || ""
  );

  if (!product) return null;

  const activeShadeObj = shades.find((s) => s.name === selectedShade);
  const displayImage = activeShadeObj?.image || product.image || "";

  const handleQuickAdd = (e) => {
    e.stopPropagation();
    onAddToBag?.(product, {
      size: resolveInitialSize(product),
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
        {(product.isNew || product.isBestSeller) && (
          <div className="product-badges">
            {product.isNew && (
              <span className="badge-pill badge-new">New</span>
            )}
            {product.isBestSeller && (
              <span className="badge-pill badge-bestseller">Best Seller</span>
            )}
          </div>
        )}

        <button
          type="button"
          className={`wishlist-float-btn ${isWishlisted ? "is-saved" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist?.(product);
          }}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          aria-pressed={Boolean(isWishlisted)}
        >
          <Heart
            size={15}
            fill={isWishlisted ? "currentColor" : "none"}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          className="product-image-trigger"
          onClick={() => onOpenProduct?.(product)}
          aria-label={`View details for ${product.name}`}
        >
          <img
            src={displayImage}
            alt={product.name}
            width={400}
            height={500}
            loading="lazy"
            decoding="async"
            className="img-cover"
          />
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
            onClick={handleQuickAdd}
          >
            <ShoppingBag size={14} aria-hidden="true" />
            <span>Add to Bag</span>
          </button>
        </div>
      </div>

      <div className="product-card-body">
        <div className="product-meta-top">
          <span>
            {[product.category, product.gender].filter(Boolean).join(" • ")}
          </span>
          <span className="product-price">{formatNpr(product.price)}</span>
        </div>

        <h3 className="product-title">
          <button type="button" onClick={() => onOpenProduct?.(product)}>
            {product.name}
          </button>
        </h3>

        {shades.length > 0 && (
          <div
            className="product-swatches"
            role="group"
            aria-label={`Available shades for ${product.name}`}
          >
            {shades.map((shade) => {
              const active = selectedShade === shade.name;
              return (
                <button
                  key={shade.id}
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
import React, { useState, useRef } from 'react';
import { Heart, Eye, ShoppingBag, Sparkles } from 'lucide-react';
import { formatNpr } from '../utils/formatPrice.js';

export default function ProductCard({
  product,
  onOpenProduct,
  onQuickView,
  onAddToBag,
  onToggleWishlist,
  isWishlisted
}) {
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const [activeColorIdx, setActiveColorIdx] = useState(0);
  const cardRef = useRef(null);

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const handleMouseMove = (e) => {
    if (!cardRef.current || prefersReducedMotion()) return;
    const rect = cardRef.current.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: Number((-relY * 8).toFixed(2)),
      rotateY: Number((relX * 8).toFixed(2))
    });
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  const displayImage =
    isHovered && product.gallery && product.gallery[1]
      ? product.gallery[1]
      : product.image;

  const normalizedColors = (product.colors || []).map((c) =>
    typeof c === 'string' ? { name: c, hex: '#b58636' } : c
  );

  const selectedColorName = normalizedColors[activeColorIdx]?.name;

  return (
    <article
      ref={cardRef}
      className="product-card-3d"
      onMouseEnter={() => setIsHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        tilt.rotateX !== 0 || tilt.rotateY !== 0
          ? {
              transform: `perspective(1000px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`
            }
          : undefined
      }
    >
      <div className={`product-media-box ${product.isIsolated ? 'is-isolated' : ''}`}>
        <div className="product-badges">
          {product.isNew && (
            <span className="badge-pill badge-new">
              <Sparkles size={10} /> NEW
            </span>
          )}
          {product.isBestSeller && (
            <span className="badge-pill badge-bestseller">ICON</span>
          )}
        </div>

        <button
          type="button"
          className={`wishlist-float-btn ${isWishlisted ? 'is-saved' : ''}`}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist?.(product);
          }}
        >
          <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>

        <button
          type="button"
          className="product-image-trigger"
          onClick={() => onOpenProduct?.(product)}
          aria-label={`View ${product.name} details`}
        >
          <img
            src={displayImage}
            alt={product.name}
            loading="lazy"
            className={product.isIsolated ? 'img-contain' : 'img-cover'}
          />
        </button>

        <div className="product-hover-bar">
          <button
            type="button"
            className="card-action-btn secondary"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView?.(product);
            }}
          >
            <Eye size={15} />
            <span>QUICK VIEW</span>
          </button>

          <button
            type="button"
            className="card-action-btn primary"
            onClick={(e) => {
              e.stopPropagation();
              onAddToBag?.(product, { color: selectedColorName });
            }}
          >
            <ShoppingBag size={15} />
            <span>ADD TO BAG</span>
          </button>
        </div>
      </div>

      <div className="product-card-body">
        <div className="product-meta-top">
          <span className="product-category">
            {product.gender} • {product.category}
          </span>
          <span className="product-price">{formatNpr(product.price)}</span>
        </div>

        <h3 className="product-title">
          <button type="button" onClick={() => onOpenProduct?.(product)}>
            {product.name}
          </button>
        </h3>

        {normalizedColors.length > 0 && (
          <div className="product-swatches" aria-label="Available finishes">
            {normalizedColors.map((swatch, idx) => (
              <button
                key={swatch.name}
                type="button"
                title={swatch.name}
                aria-label={`Select color ${swatch.name}`}
                className={`swatch-dot ${idx === activeColorIdx ? 'is-active' : ''}`}
                style={{ backgroundColor: swatch.hex }}
                onClick={() => setActiveColorIdx(idx)}
              />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
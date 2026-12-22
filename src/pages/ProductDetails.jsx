import React, { useState, useEffect, useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ShoppingBag,
  Heart,
  ShieldCheck,
  Truck,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { formatNpr } from "../utils/formatPrice.js";
import {
  extractShades,
  resolveInitialSize,
} from "../utils/productFitAndMedia.js";
import LookbookMotionBackdrop from "../components/LookbookMotionBackdrop.jsx";

export default function ProductDetails({
  product,
  products = [],
  onBack,
  onOpenProduct,
  onAddToBag,
  onToggleWishlist,
  isWishlisted,
}) {
  const prefersReducedMotion = useReducedMotion();

  const galleryImages = useMemo(() => {
    if (!product) return [];
    const list = [
      product.image,
      ...(Array.isArray(product.images) ? product.images : []),
    ].filter(Boolean);
    return Array.from(new Set(list));
  }, [product]);

  const shades = useMemo(() => extractShades(product), [product]);
  const sizes = useMemo(() => {
    if (!product) return ["S", "M", "L"];
    if (Array.isArray(product.sizes) && product.sizes.length > 0) {
      return product.sizes;
    }
    return ["S", "M", "L"];
  }, [product]);

  const [selectedImage, setSelectedImage] = useState("");
  const [selectedShade, setSelectedShade] = useState("");
  const [selectedSize, setSelectedSize] = useState("M");

  useEffect(() => {
    if (!product) return;
    setSelectedImage(galleryImages[0] || product.image || "");
    setSelectedShade(shades[0]?.name || product.color || "Noir");
    setSelectedSize(resolveInitialSize(product));
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
  }, [product, galleryImages, shades, prefersReducedMotion]);

  const relatedProducts = useMemo(() => {
    if (!product || !Array.isArray(products)) return [];
    const sameCategory = products.filter(
      (item) => item.id !== product.id && item.category === product.category
    );
    const fallback = products.filter((item) => item.id !== product.id);
    return [...sameCategory, ...fallback].slice(0, 4);
  }, [product, products]);

  if (!product) {
    return (
      <section
        className="product-details-page lookbook-shared-surface"
        style={{ position: "relative", overflow: "hidden" }}
      >
        <LookbookMotionBackdrop />
        <div className="container" style={{ position: "relative", zIndex: 1 }}>
          <div className="empty-catalog-state">
            <h3>Creation Not Found</h3>
            <p>Return to the Sisterhood Atelier archive to browse available pieces.</p>
            <button
              type="button"
              className="btn-primary-gold"
              onClick={() => onBack?.()}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>BACK TO ATELIER</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const wishlisted =
    typeof isWishlisted === "function" ? Boolean(isWishlisted(product.id)) : false;
  const activeImage = selectedImage || product.image || galleryImages[0] || "";
  const compositionText =
    product.composition ||
    product.fabric ||
    product.material ||
    "Hand-loomed Nepali silk & Himalayan wool blend";

  const handleAdd = () => {
    onAddToBag?.(product, {
      size: selectedSize,
      shade: selectedShade,
      color: selectedShade,
      image: activeImage,
      quantity: 1,
    });
  };

  return (
    <section
      className="product-details-page lookbook-shared-surface"
      style={{ position: "relative", overflow: "hidden" }}
      aria-labelledby="product-details-heading"
    >
      <LookbookMotionBackdrop />

      <div className="container" style={{ position: "relative", zIndex: 1 }}>
        <div className="details-topbar">
          <button
            type="button"
            className="btn-outline"
            onClick={() => onBack?.()}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>BACK</span>
          </button>

          <nav className="breadcrumb" aria-label="Breadcrumb">
            <span>Sisterhood</span>
            <span aria-hidden="true">/</span>
            {product.category && (
              <>
                <span>{product.category}</span>
                <span aria-hidden="true">/</span>
              </>
            )}
            <span>{product.name}</span>
          </nav>
        </div>

        <motion.div
          className="details-grid"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.12 : 0.28 }}
        >
          <div className="details-stage-wrapper">
            <img
              src={activeImage}
              alt={product.name}
              className="details-main-img"
            />

            {galleryImages.length > 1 && (
              <div className="details-thumbs">
                {galleryImages.map((imgSrc, idx) => {
                  const isThumbActive = activeImage === imgSrc;
                  return (
                    <button
                      key={`${imgSrc}-${idx}`}
                      type="button"
                      aria-label={`View angle ${idx + 1} of ${product.name}`}
                      aria-pressed={isThumbActive}
                      className={`details-thumb-btn ${isThumbActive ? "active" : ""}`}
                      onClick={() => setSelectedImage(imgSrc)}
                    >
                      <img src={imgSrc} alt={`${product.name} view ${idx + 1}`} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="details-info">
            <div className="details-meta">
              <span className="eyebrow-gold">
                <Sparkles size={13} aria-hidden="true" />
                {[product.gender, product.category, product.collection]
                  .filter(Boolean)
                  .join(" • ")}
              </span>
              {product.isNew && <span className="badge-pill badge-new">New</span>}
              {product.isBestSeller && (
                <span className="badge-pill badge-bestseller">Signature</span>
              )}
            </div>

            <h1 id="product-details-heading">{product.name}</h1>
            <p className="details-price">{formatNpr(product.price)}</p>

            {product.description && (
              <p className="details-description">{product.description}</p>
            )}

            <div className="quickview-composition">
              <span>{compositionText}</span>
            </div>

            {shades.length > 0 && (
              <div className="selector-group">
                <span className="selector-label">
                  Shade: <strong>{selectedShade}</strong>
                </span>
                <div className="swatch-row" role="group" aria-label="Select shade">
                  {shades.map((shade) => {
                    const shadeName = shade.name || shade;
                    const shadeHex = shade.hex || "#211c19";
                    const isActive = selectedShade === shadeName;
                    return (
                      <button
                        key={shadeName}
                        type="button"
                        aria-pressed={isActive}
                        className={`swatch-pill ${isActive ? "is-active" : ""}`}
                        onClick={() => {
                          setSelectedShade(shadeName);
                          if (shade.image) setSelectedImage(shade.image);
                        }}
                      >
                        <span
                          className="swatch-circle"
                          style={{ backgroundColor: shadeHex }}
                        />
                        <span>{shadeName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="selector-group">
              <span className="selector-label">
                Size: <strong>{selectedSize}</strong>
              </span>
              <div className="size-row" role="group" aria-label="Select size">
                {sizes.map((size) => {
                  const isActive = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={isActive}
                      className={`size-box-btn ${isActive ? "is-active" : ""}`}
                      onClick={() => setSelectedSize(size)}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="details-actions">
              <button
                type="button"
                className="btn-primary-gold"
                onClick={handleAdd}
              >
                <ShoppingBag size={16} aria-hidden="true" />
                <span>ADD TO ATELIER BAG</span>
              </button>

              <button
                type="button"
                className={`btn-outline ${wishlisted ? "is-wishlisted" : ""}`}
                aria-pressed={wishlisted}
                onClick={() => onToggleWishlist?.(product)}
              >
                <Heart
                  size={16}
                  aria-hidden="true"
                  fill={wishlisted ? "currentColor" : "none"}
                />
                <span>{wishlisted ? "SAVED IN WISHLIST" : "SAVE TO WISHLIST"}</span>
              </button>
            </div>

            <div className="details-notes">
              <div>
                <Truck size={15} aria-hidden="true" />
                <span>
                  Complimentary Kathmandu Valley delivery above NPR 15,000;
                  nationwide courier above NPR 25,000.
                </span>
              </div>
              <div>
                <ShieldCheck size={15} aria-hidden="true" />
                <span>
                  Crafted in small batches in Kathmandu &amp; Patan with
                  atelier authenticity guarantee.
                </span>
              </div>
              <div>
                <RotateCcw size={15} aria-hidden="true" />
                <span>
                  Size &amp; fit exchange support available within 7 days of
                  delivery.
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {relatedProducts.length > 0 && (
          <div className="related-section">
            <h2>Companion Atelier Pieces</h2>
            <div className="related-grid">
              {relatedProducts.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="related-card"
                  onClick={() => onOpenProduct?.(item)}
                >
                  <img
                    src={item.image || item.images?.[0]}
                    alt={item.name}
                    loading="lazy"
                    decoding="async"
                  />
                  <div>
                    <span>{item.name}</span>
                    <span className="product-price">{formatNpr(item.price)}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
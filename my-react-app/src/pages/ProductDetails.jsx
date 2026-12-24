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
  extractGallery,
  extractShades,
  extractSizes,
  resolveInitialSize,
} from "../utils/productFitAndMedia.js";
import LookbookMotionBackdrop from "../components/LookbookMotionBackdrop.jsx";

const FALLBACK_SIZES = ["XS", "S", "M", "L", "XL"];

function safeGallery(product) {
  try {
    const result = extractGallery(product);
    if (Array.isArray(result) && result.length > 0) {
      return result.filter(Boolean);
    }
  } catch {
    // Fall through to safe product fields.
  }

  const candidates = [
    product?.image,
    ...(Array.isArray(product?.images) ? product.images : []),
    ...(Array.isArray(product?.variants)
      ? product.variants.map((v) => v?.image)
      : []),
  ].filter(Boolean);

  return [...new Set(candidates)];
}

function safeShades(product) {
  try {
    const result = extractShades(product);
    if (Array.isArray(result)) return result;
  } catch {
    // Fall through to variant mapping.
  }

  if (!Array.isArray(product?.variants)) return [];
  return product.variants.map((variant, idx) => ({
    id: variant?._id || variant?.id || idx,
    name: variant?.colorName || variant?.name || `Edition ${idx + 1}`,
    swatch: variant?.hex || variant?.color || "#211c19",
    stock: typeof variant?.stock === "number" ? variant.stock : undefined,
    image: variant?.image || "",
  }));
}

function safeSizes(product) {
  try {
    const result = extractSizes(product);
    if (Array.isArray(result) && result.length > 0) return result;
  } catch {
    // Fall through to fallback sizes.
  }

  if (Array.isArray(product?.sizes) && product.sizes.length > 0) {
    return product.sizes;
  }
  return FALLBACK_SIZES;
}

function safeInitialSize(product, availableSizes) {
  try {
    const resolved = resolveInitialSize(product);
    if (resolved) return resolved;
  } catch {
    // Fall through to first available size.
  }
  return availableSizes[0] || "M";
}

export default function ProductDetails({
  product,
  products = [],
  relatedProducts: relatedProductsProp,
  onBack,
  onOpenProduct,
  onAddToBag,
  onToggleWishlist,
  isWishlisted,
  isAdmin = false,
}) {
  const prefersReducedMotion = useReducedMotion();

  const galleryImages = useMemo(() => safeGallery(product), [product]);
  const shades = useMemo(() => safeShades(product), [product]);
  const sizes = useMemo(() => safeSizes(product), [product]);

  const [selectedImage, setSelectedImage] = useState("");
  const [selectedShade, setSelectedShade] = useState("");
  const [selectedSize, setSelectedSize] = useState("M");

  useEffect(() => {
    if (!product) return;
    setSelectedImage(galleryImages[0] || product.image || "");
    setSelectedShade(shades[0]?.name || "");
    setSelectedSize(safeInitialSize(product, sizes));
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [product, galleryImages, shades, sizes, prefersReducedMotion]);

  const relatedProducts = useMemo(() => {
    if (Array.isArray(relatedProductsProp) && relatedProductsProp.length > 0) {
      return relatedProductsProp.slice(0, 4);
    }
    if (!product || !Array.isArray(products)) return [];
    const currentKey = String(
      product.id || product.slug || product.productId || product._id || ""
    );
    const sameCategory = products.filter((item) => {
      const itemKey = String(
        item.id || item.slug || item.productId || item._id || ""
      );
      return itemKey !== currentKey && item.category === product.category;
    });
    const fallback = products.filter((item) => {
      const itemKey = String(
        item.id || item.slug || item.productId || item._id || ""
      );
      return itemKey !== currentKey && !sameCategory.includes(item);
    });
    return [...sameCategory, ...fallback].slice(0, 4);
  }, [product, products, relatedProductsProp]);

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
            <p>
              Return to the Sisterhood Atelier archive to browse available
              pieces.
            </p>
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

  const productKey = String(
    product.id || product.slug || product.productId || product._id || ""
  );
  const displayTitle = product.title || product.name || "Untitled Piece";
  const displayPrice = product.priceNpr ?? product.price ?? 0;

  const wishlisted =
    typeof isWishlisted === "function"
      ? Boolean(isWishlisted(productKey))
      : Boolean(isWishlisted);

  const selectedShadeObj =
    shades.find((s) => s.name === selectedShade) || shades[0] || null;
  const variantOutOfStock =
    typeof selectedShadeObj?.stock === "number" && selectedShadeObj.stock <= 0;
  const isOutOfStock = product.inStock === false || variantOutOfStock;

  const activeImage = selectedImage || product.image || galleryImages[0] || "";
  const compositionText =
    product.composition ||
    product.fabric ||
    product.material ||
    "Hand-loomed Nepali silk & Himalayan wool blend";

  const handleAdd = () => {
    if (isOutOfStock) return;
    onAddToBag?.(product, {
      size: selectedSize,
      colorName: selectedShade,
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
            <span>{displayTitle}</span>
          </nav>
        </div>

        <motion.div
          className="details-grid"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.12 : 0.28 }}
        >
          <div className="details-stage-wrapper">
            {activeImage ? (
              <img
                src={activeImage}
                alt={displayTitle}
                className="details-main-img"
              />
            ) : (
              <div className="details-main-img is-placeholder" aria-hidden="true">
                {displayTitle}
              </div>
            )}

            {galleryImages.length > 1 && (
              <div className="details-thumbs">
                {galleryImages.map((imgSrc, idx) => {
                  const isThumbActive = activeImage === imgSrc;
                  return (
                    <button
                      key={`${imgSrc}-${idx}`}
                      type="button"
                      aria-label={`View angle ${idx + 1} of ${displayTitle}`}
                      aria-pressed={isThumbActive}
                      className={`details-thumb-btn ${
                        isThumbActive ? "active" : ""
                      }`}
                      onClick={() => setSelectedImage(imgSrc)}
                    >
                      <img
                        src={imgSrc}
                        alt={`${displayTitle} view ${idx + 1}`}
                      />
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
                {[product.category, product.collection]
                  .filter(Boolean)
                  .join(" • ")}
              </span>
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

            <h1 id="product-details-heading">{displayTitle}</h1>
            <p className="details-price">{formatNpr(displayPrice)}</p>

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
                  {typeof selectedShadeObj?.stock === "number" && (
                    <span className="ml-body-text">
                      {" "}
                      ({selectedShadeObj.stock > 0
                        ? `${selectedShadeObj.stock} in stock`
                        : "Out of stock"})
                    </span>
                  )}
                </span>
                <div
                  className="swatch-row"
                  role="group"
                  aria-label="Select shade"
                >
                  {shades.map((shade) => {
                    const shadeName = shade.name || "";
                    const shadeHex = shade.swatch || "#211c19";
                    const isActive = selectedShade === shadeName;
                    return (
                      <button
                        key={shade.id || shadeName}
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
                disabled={isOutOfStock}
                onClick={handleAdd}
              >
                <ShoppingBag size={16} aria-hidden="true" />
                <span>
                  {isOutOfStock ? "OUT OF STOCK" : "ADD TO ATELIER BAG"}
                </span>
              </button>

              {!isAdmin && (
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
                  <span>
                    {wishlisted ? "SAVED IN WISHLIST" : "SAVE TO WISHLIST"}
                  </span>
                </button>
              )}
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
              {relatedProducts.map((item) => {
                const itemKey =
                  item.id || item.slug || item.productId || item._id;
                const itemTitle = item.title || item.name || "Untitled Piece";
                const itemImg =
                  item.image || item.images?.[0] || item.variants?.[0]?.image || "";
                return (
                  <button
                    key={itemKey}
                    type="button"
                    className="related-card"
                    onClick={() => onOpenProduct?.(item)}
                  >
                    {itemImg && (
                      <img
                        src={itemImg}
                        alt={itemTitle}
                        loading="lazy"
                        decoding="async"
                      />
                    )}
                    <div>
                      <span>{itemTitle}</span>
                      <span className="product-price">
                        {formatNpr(item.priceNpr ?? item.price ?? 0)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
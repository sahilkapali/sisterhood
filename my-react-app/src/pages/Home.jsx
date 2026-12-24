import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import ProductCard from "../components/ProductCard.jsx";
import LookbookMotionBackdrop from "../components/LookbookMotionBackdrop.jsx";
import { formatNpr } from "../utils/formatPrice.js";

const COLLECTION_PILLARS = [
  {
    id: "women",
    title: "Women's Atelier",
    subtitle: "Hand-loomed Nepali silk, heritage weaves & draped silhouettes",
    filter: "Women",
  },
  {
    id: "men",
    title: "Men's Tailoring",
    subtitle: "Structured linen-wool jackets, kurtas & everyday refinement",
    filter: "Men",
  },
  {
    id: "accessories",
    title: "Patan Craft & Bags",
    subtitle: "Mithila crescent silhouettes, brass clasps & artisan leather",
    filter: "Accessories",
  },
  {
    id: "signature",
    title: "Signature Archive",
    subtitle: "Most-loved timeless pieces curated for quiet comfort",
    filter: "Signature",
  },
];

function getProductImage(product, fallback = "") {
  if (!product) return fallback;
  return product.image || product.images?.[0] || fallback;
}

function getProductPriceNpr(product) {
  return product?.priceNpr ?? product?.price ?? 0;
}

function normalizeAngle(deg) {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

export default function Home({
  products = [],
  activeFilter = "All",
  onFilterChange,
  onOpenProduct,
  onQuickView,
  onAddToBag,
  onToggleWishlist,
  isWishlisted,
  isAdmin = false,
  onNavigateCollections,
  onNavigate,
  scrollTarget = null,
  onClearScrollTarget,
}) {
  const prefersReducedMotion = useReducedMotion();

  const activeProducts = useMemo(() => {
    if (!Array.isArray(products)) return [];
    return products.filter(
      (item) => item && item.isActive !== false && item.archived !== true
    );
  }, [products]);

  const lookbookItems = useMemo(
    () => activeProducts.slice(0, 8),
    [activeProducts]
  );

  const featuredProducts = useMemo(() => {
    const normalizedFilter = String(activeFilter || "All").trim().toLowerCase();
    let filtered = activeProducts;

    if (normalizedFilter === "signature") {
      filtered = activeProducts.filter((item) => Boolean(item.isBestSeller));
    } else if (normalizedFilter && normalizedFilter !== "all") {
      const target =
        normalizedFilter === "heritage" ? "footwear" : normalizedFilter;
      filtered = activeProducts.filter(
        (item) => String(item.category || "").toLowerCase() === target
      );
    }

    return (filtered.length > 0 ? filtered : activeProducts).slice(0, 8);
  }, [activeProducts, activeFilter]);

  const pillarCards = useMemo(() => {
    const primaryFallback = getProductImage(activeProducts[0], "");

    return COLLECTION_PILLARS.map((pillar, index) => {
      const matched = activeProducts.find((item) => {
        if (pillar.filter === "Signature") {
          return Boolean(item.isBestSeller);
        }
        return (
          String(item.category || "").toLowerCase() ===
          pillar.filter.toLowerCase()
        );
      });

      const fallbackItem = activeProducts[index] || activeProducts[0];
      const image =
        getProductImage(matched, "") ||
        getProductImage(fallbackItem, primaryFallback);

      return { ...pillar, image };
    });
  }, [activeProducts]);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [orbitAngle, setOrbitAngle] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const angleRef = useRef(0);
  const dragStateRef = useRef({
    active: false,
    startX: 0,
    startAngle: 0,
    moved: false,
  });

  useEffect(() => {
    if (selectedIndex >= lookbookItems.length) {
      setSelectedIndex(0);
    }
  }, [lookbookItems.length, selectedIndex]);

  useEffect(() => {
    if (!scrollTarget) return;
    const el = document.getElementById(scrollTarget);
    if (el) {
      el.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    }
    onClearScrollTarget?.();
  }, [scrollTarget, prefersReducedMotion, onClearScrollTarget]);

  const count = lookbookItems.length;
  const stepAngle = count > 0 ? 360 / count : 45;

  useEffect(() => {
    if (count <= 1 || prefersReducedMotion) {
      return;
    }

    let rafId = null;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (!dragStateRef.current.active) {
        const nextAngle = normalizeAngle(angleRef.current + dt * 11);
        angleRef.current = nextAngle;
        setOrbitAngle(nextAngle);

        const activeIdx =
          Math.round(((360 - nextAngle) % 360) / stepAngle) % count;
        setSelectedIndex((prev) => (prev === activeIdx ? prev : activeIdx));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [count, stepAngle, prefersReducedMotion]);

  const focusLookbookIndex = (index) => {
    if (count === 0) return;
    const wrapped = ((index % count) + count) % count;
    const targetAngle = normalizeAngle(-(wrapped * stepAngle));
    angleRef.current = targetAngle;
    setSelectedIndex(wrapped);
    setOrbitAngle(targetAngle);
  };

  const handlePointerDown = (e) => {
    if (count === 0) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startAngle: angleRef.current,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!dragStateRef.current.active || count === 0) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 4) {
      dragStateRef.current.moved = true;
    }
    const nextAngle = normalizeAngle(dragStateRef.current.startAngle + dx * 0.42);
    angleRef.current = nextAngle;
    setOrbitAngle(nextAngle);

    const activeIdx =
      Math.round(((360 - nextAngle) % 360) / stepAngle) % count;
    setSelectedIndex((prev) => (prev === activeIdx ? prev : activeIdx));
  };

  const handlePointerUp = () => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDragging(false);
  };

  const goToArchive = (filter = "All") => {
    onFilterChange?.(filter);
    if (typeof onNavigateCollections === "function") {
      onNavigateCollections(filter);
    } else {
      onNavigate?.("collections", { filter });
    }
  };

  const activeLookbookItem =
    lookbookItems[selectedIndex] || lookbookItems[0] || null;

  return (
    <div id="maison-heritage" className="home-page">
      {/* Interactive 360° Atelier Lookbook */}
      <section
        className="lookbook-360-section"
        aria-label="Interactive 360 Atelier Lookbook"
      >
        <LookbookMotionBackdrop />

        <div className="container" style={{ position: "relative", zIndex: 1 }}>
          <div
            className={`lookbook-360-stage ${isDragging ? "is-dragging" : ""}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            <div className="lookbook-360-orbit-track">
              <div
                className="lookbook-360-spinner"
                style={{ transform: `rotate(${orbitAngle}deg)` }}
              >
                {lookbookItems.map((item, idx) => {
                  const angle = idx * stepAngle;
                  const isSelected = idx === selectedIndex;
                  const cardImg = getProductImage(item, "");
                  const cardName = item.title || item.name || "Piece";

                  return (
                    <button
                      key={item.id || item.slug || idx}
                      type="button"
                      className={`lookbook-360-card ${
                        isSelected ? "is-selected" : ""
                      }`}
                      style={{
                        transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(calc(var(--orbit-radius) * -1)) rotate(${
                          -angle - orbitAngle
                        }deg)`,
                      }}
                      aria-label={`Inspect ${cardName} in lookbook`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (dragStateRef.current.moved) return;
                        focusLookbookIndex(idx);
                        onQuickView?.(item);
                      }}
                    >
                      {cardImg && (
                        <img src={cardImg} alt={cardName} draggable={false} />
                      )}
                      <span className="lookbook-360-card-label">
                        {String(idx + 1).padStart(2, "0")} •{" "}
                        {formatNpr(getProductPriceNpr(item))}
                      </span>
                    </button>
                  );
                })}
              </div>

              {activeLookbookItem && (
                <button
                  type="button"
                  className="lookbook-360-center-model"
                  onClick={() => {
                    if (dragStateRef.current.moved) return;
                    onQuickView?.(activeLookbookItem);
                  }}
                  aria-label={`Quick view ${
                    activeLookbookItem.title || activeLookbookItem.name || "piece"
                  }`}
                >
                  {getProductImage(activeLookbookItem, "") && (
                    <img
                      src={getProductImage(activeLookbookItem, "")}
                      alt={
                        activeLookbookItem.title ||
                        activeLookbookItem.name ||
                        "Featured piece"
                      }
                      draggable={false}
                    />
                  )}
                  <div className="lookbook-center-caption">
                    <span className="lookbook-center-name">
                      {activeLookbookItem.title || activeLookbookItem.name}
                    </span>
                    <span className="lookbook-center-cta">
                      <span>{formatNpr(getProductPriceNpr(activeLookbookItem))}</span>
                      <ArrowRight size={12} aria-hidden="true" />
                    </span>
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Curated Collections & Featured Pieces */}
      <section
        id="home-collections"
        className="home-collections-section lookbook-shared-surface"
        style={{ position: "relative", overflow: "hidden" }}
        aria-labelledby="home-collections-heading"
      >
        <LookbookMotionBackdrop />

        <div className="container" style={{ position: "relative", zIndex: 1 }}>
          <div className="section-header-row">
            <div>
              <h2 id="home-collections-heading" className="section-title">
                Seasonal Collections &amp; Pieces
              </h2>
            </div>

            <button
              type="button"
              className="btn-ghost"
              onClick={() => goToArchive("All")}
            >
              <span>EXPLORE FULL ARCHIVE</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>

          <div className="products-grid-4" style={{ marginBottom: "2.25rem" }}>
            {pillarCards.map((pillar) => (
              <motion.button
                key={pillar.id}
                type="button"
                className="related-card"
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: prefersReducedMotion ? 0.1 : 0.26,
                }}
                onClick={() => goToArchive(pillar.filter)}
              >
                {pillar.image && (
                  <img
                    src={pillar.image}
                    alt={pillar.title}
                    loading="lazy"
                    decoding="async"
                  />
                )}
                <div>
                  <span className="eyebrow-gold">{pillar.filter}</span>
                  <strong
                    style={{
                      fontFamily: "var(--font-display)",
                      fontSize: "1.22rem",
                      fontWeight: 500,
                    }}
                  >
                    {pillar.title}
                  </strong>
                  <span className="ml-body-text" style={{ fontSize: "0.78rem" }}>
                    {pillar.subtitle}
                  </span>
                </div>
              </motion.button>
            ))}
          </div>

          <div className="products-grid-4">
            {featuredProducts.map((product) => {
              const productKey = product.id || product.slug || product.productId;
              return (
                <ProductCard
                  key={productKey}
                  product={product}
                  onOpenProduct={onOpenProduct}
                  onQuickView={onQuickView}
                  onAddToBag={onAddToBag}
                  onToggleWishlist={isAdmin ? undefined : onToggleWishlist}
                  isWishlisted={
                    typeof isWishlisted === "function"
                      ? Boolean(isWishlisted(productKey))
                      : false
                  }
                />
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
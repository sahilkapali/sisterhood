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

function normalizeAngle(deg) {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

export default function Home({
  products = [],
  onOpenProduct,
  onQuickView,
  onAddToBag,
  onToggleWishlist,
  isWishlisted,
  onNavigateCollections,
  onNavigate,
  scrollTarget = null,
  onClearScrollTarget,
}) {
  const prefersReducedMotion = useReducedMotion();

  const lookbookItems = useMemo(() => {
    if (!Array.isArray(products) || products.length === 0) return [];
    return products.slice(0, 8);
  }, [products]);

  const featuredProducts = useMemo(() => {
    if (!Array.isArray(products)) return [];
    return products.slice(0, 8);
  }, [products]);

  const pillarCards = useMemo(() => {
    const safeProducts = Array.isArray(products) ? products : [];
    const primaryFallback = getProductImage(safeProducts[0], "");

    return COLLECTION_PILLARS.map((pillar, index) => {
      const matched = safeProducts.find((item) => {
        const cats = [
          item.category,
          item.collection,
          ...(Array.isArray(item.categories) ? item.categories : []),
          ...(Array.isArray(item.tags) ? item.tags : []),
        ]
          .filter(Boolean)
          .map((v) => String(v).toLowerCase());

        return cats.some((c) => c.includes(pillar.filter.toLowerCase()));
      });

      const fallbackItem = safeProducts[index] || safeProducts[0];
      const image =
        getProductImage(matched, "") ||
        getProductImage(fallbackItem, primaryFallback);

      return { ...pillar, image };
    });
  }, [products]);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [orbitAngle, setOrbitAngle] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef({
    active: false,
    startX: 0,
    startAngle: 0,
    moved: false,
  });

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
        setOrbitAngle((prev) => {
          const next = normalizeAngle(prev + dt * 11);
          if (count > 0) {
            const activeIdx =
              Math.round(((360 - next) % 360) / stepAngle) % count;
            setSelectedIndex(activeIdx);
          }
          return next;
        });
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
    setSelectedIndex(wrapped);
    const targetAngle = normalizeAngle(-(wrapped * stepAngle));
    setOrbitAngle(targetAngle);
  };

  const handlePointerDown = (e) => {
    if (count === 0) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startAngle: orbitAngle,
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
    setOrbitAngle(nextAngle);
    const activeIdx =
      Math.round(((360 - nextAngle) % 360) / stepAngle) % count;
    setSelectedIndex(activeIdx);
  };

  const handlePointerUp = () => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDragging(false);
  };

  const goToArchive = (filter = "All") => {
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

                  return (
                    <button
                      key={item.id ?? idx}
                      type="button"
                      className={`lookbook-360-card ${
                        isSelected ? "is-selected" : ""
                      }`}
                      style={{
                        transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(calc(var(--orbit-radius) * -1)) rotate(${
                          -angle - orbitAngle
                        }deg)`,
                      }}
                      aria-label={`Inspect ${item.name} in lookbook`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (dragStateRef.current.moved) return;
                        focusLookbookIndex(idx);
                        onQuickView?.(item);
                      }}
                    >
                      {cardImg && (
                        <img src={cardImg} alt={item.name} draggable={false} />
                      )}
                      <span className="lookbook-360-card-label">
                        {String(idx + 1).padStart(2, "0")} •{" "}
                        {formatNpr(item.price)}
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
                  aria-label={`Quick view ${activeLookbookItem.name}`}
                >
                  {getProductImage(activeLookbookItem, "") && (
                    <img
                      src={getProductImage(activeLookbookItem, "")}
                      alt={activeLookbookItem.name}
                      draggable={false}
                    />
                  )}
                  <div className="lookbook-center-caption">
                    <span className="lookbook-center-name">
                      {activeLookbookItem.name}
                    </span>
                    <span className="lookbook-center-cta">
                      <span>{formatNpr(activeLookbookItem.price)}</span>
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
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onOpenProduct={onOpenProduct}
                onQuickView={onQuickView}
                onAddToBag={onAddToBag}
                onToggleWishlist={onToggleWishlist}
                isWishlisted={
                  typeof isWishlisted === "function"
                    ? Boolean(isWishlisted(product.id))
                    : false
                }
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
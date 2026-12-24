import React, { useState, useEffect, useRef, useMemo } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Eye } from "lucide-react";
import { PRODUCTS } from "../data/products.js";
import { formatNpr } from "../utils/formatPrice.js";
import LookbookMotionBackdrop from "./LookbookMotionBackdrop.jsx";

function getItemImage(item) {
  if (!item) return "";
  return item.image || (Array.isArray(item.images) ? item.images[0] : "") || "";
}

function getItemTitle(item) {
  return item?.title || item?.name || "Piece";
}

function getItemPriceNpr(item) {
  return item?.priceNpr ?? item?.price ?? 0;
}

export default function OrbitalCarousel({
  products = [],
  onQuickView,
  videoSrc = "",
  backdropImage = "",
  backdropImages = [],
}) {
  const prefersReducedMotion = useReducedMotion();

  const lookbookItems = useMemo(() => {
    const source =
      Array.isArray(products) && products.length > 0 ? products : PRODUCTS;
    return source
      .filter(
        (item) =>
          item &&
          item.isActive !== false &&
          item.archived !== true &&
          Boolean(getItemImage(item))
      )
      .slice(0, 8);
  }, [products]);

  const [angle, setAngle] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const angleRef = useRef(0);
  const velocityRef = useRef(0);
  const dragRef = useRef({
    active: false,
    startX: 0,
    lastX: 0,
    lastTime: 0,
    startAngle: 0,
    didDrag: false,
  });

  const activeIndex = useMemo(() => {
    if (lookbookItems.length === 0) return 0;
    const step = 360 / lookbookItems.length;
    const normalized = ((-angle % 360) + 360) % 360;
    return Math.round(normalized / step) % lookbookItems.length;
  }, [angle, lookbookItems.length]);

  useEffect(() => {
    if (lookbookItems.length === 0) return;

    let frameId;
    let lastTime = performance.now();
    const baseDegreesPerSecond = prefersReducedMotion ? 0 : 12;

    const tick = (now) => {
      const deltaSec = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!dragRef.current.active) {
        const inertiaStep = velocityRef.current * deltaSec;
        velocityRef.current *= Math.pow(0.04, deltaSec);
        if (Math.abs(velocityRef.current) < 0.2) {
          velocityRef.current = 0;
        }

        if (baseDegreesPerSecond !== 0 || inertiaStep !== 0) {
          const nextAngle =
            angleRef.current - baseDegreesPerSecond * deltaSec + inertiaStep;
          angleRef.current = nextAngle;
          setAngle(nextAngle);
        }
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [lookbookItems.length, prefersReducedMotion]);

  const handlePointerDown = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    velocityRef.current = 0;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      lastX: e.clientX,
      lastTime: performance.now(),
      startAngle: angleRef.current,
      didDrag: false,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const now = performance.now();
    const deltaX = e.clientX - dragRef.current.startX;
    const stepDx = e.clientX - dragRef.current.lastX;
    const dt = Math.max((now - dragRef.current.lastTime) / 1000, 0.008);

    if (Math.abs(deltaX) > 8) {
      if (!dragRef.current.didDrag) {
        dragRef.current.didDrag = true;
        setIsDragging(true);
      }
      const nextAngle = dragRef.current.startAngle + deltaX * 0.42;
      angleRef.current = nextAngle;
      setAngle(nextAngle);

      const instantVelocity = (stepDx * 0.42) / dt;
      velocityRef.current = Math.max(-260, Math.min(260, instantVelocity));
    }

    dragRef.current.lastX = e.clientX;
    dragRef.current.lastTime = now;
  };

  const finishPointerDrag = (e) => {
    if (e?.currentTarget?.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
  };

  const handleSelectAndPopDetails = (product, index = null) => {
    if (dragRef.current.didDrag) {
      dragRef.current.didDrag = false;
      return;
    }
    velocityRef.current = 0;
    if (typeof index === "number" && lookbookItems.length > 0) {
      const step = 360 / lookbookItems.length;
      const targetAngle = -index * step;
      angleRef.current = targetAngle;
      setAngle(targetAngle);
    }
    if (product && typeof onQuickView === "function") {
      onQuickView(product);
    }
  };

  const centerLook = lookbookItems[activeIndex] || lookbookItems[0];
  const centerTitle = getItemTitle(centerLook);
  const centerImage = getItemImage(centerLook);
  const centerSubtitle = centerLook?.subtitle || centerLook?.heritageSubtitle;

  return (
    <section
      className="lookbook-360-section"
      aria-label="360 degree rotating Nepali atelier lookbook"
    >
      <LookbookMotionBackdrop
        videoSrc={videoSrc}
        backdropImage={backdropImage}
        backdropImages={backdropImages}
      />

      <div className="container" style={{ position: "relative", zIndex: 1 }}>
        <div
          className={`lookbook-360-stage ${isDragging ? "is-dragging" : ""}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishPointerDrag}
          onPointerCancel={finishPointerDrag}
          style={{ touchAction: "pan-y" }}
          role="region"
          aria-label="360 degree rotating fashion lookbook. Drag left or right to rotate."
        >
          <div className="lookbook-360-orbit-track">
            <svg
              viewBox="0 0 540 540"
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
                opacity: 0.44,
              }}
            >
              <circle
                cx="270"
                cy="270"
                r="248"
                fill="none"
                stroke="rgba(215, 174, 104, 0.35)"
                strokeWidth="1"
              />
              <circle
                cx="270"
                cy="270"
                r="146"
                fill="none"
                stroke="rgba(215, 174, 104, 0.42)"
                strokeWidth="1"
                strokeDasharray="3 5"
              />
              {Array.from({ length: 8 }).map((_, idx) => (
                <g key={idx} transform={`rotate(${idx * 45} 270 270)`}>
                  <polygon
                    points="270,12 275,22 270,32 265,22"
                    fill={idx % 2 === 0 ? "#d7ae68" : "#8b232e"}
                  />
                  <line
                    x1="270"
                    y1="138"
                    x2="270"
                    y2="154"
                    stroke="rgba(215, 174, 104, 0.45)"
                    strokeWidth="1"
                  />
                </g>
              ))}
            </svg>

            <div
              className="lookbook-360-spinner"
              style={{
                transform: `rotate(${angle}deg)`,
              }}
            >
              {lookbookItems.map((product, index) => {
                const itemAngle = (360 / lookbookItems.length) * index;
                const isActive = index === activeIndex;
                const worldRad = ((itemAngle + angle) * Math.PI) / 180;
                const depthScale = 0.94 + 0.1 * ((Math.cos(worldRad) + 1) / 2);
                const itemKey =
                  product.id || product.slug || product.productId || index;
                const itemTitle = getItemTitle(product);
                const itemImage = getItemImage(product);

                return (
                  <button
                    key={itemKey}
                    type="button"
                    aria-pressed={isActive}
                    className={`lookbook-360-card ${isActive ? "is-selected" : ""}`}
                    style={{
                      transform: `translate(-50%, -50%) rotate(${itemAngle}deg) translateY(calc(var(--orbit-radius) * -1)) rotate(${-itemAngle - angle}deg) scale(${depthScale.toFixed(3)})`,
                    }}
                    onClick={() => handleSelectAndPopDetails(product, index)}
                    aria-label={`Quick view ${itemTitle}`}
                  >
                    <img
                      src={itemImage}
                      alt={itemTitle}
                      draggable="false"
                      loading="eager"
                      fetchPriority={index < 4 ? "high" : "auto"}
                    />
                    <span className="lookbook-360-card-label">
                      {String(index + 1).padStart(2, "0")} •{" "}
                      {formatNpr(getItemPriceNpr(product))}
                    </span>
                  </button>
                );
              })}
            </div>

            {centerLook && (
              <button
                type="button"
                className="lookbook-360-center-model"
                onClick={() => handleSelectAndPopDetails(centerLook, activeIndex)}
                aria-label={`Quick view ${centerTitle}`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={
                      centerLook.id || centerLook.slug || centerLook.productId
                    }
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.94 }
                    }
                    animate={{ opacity: 1, scale: 1 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 1.04 }
                    }
                    transition={{
                      duration: prefersReducedMotion ? 0.12 : 0.32,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{
                      position: "relative",
                      width: "100%",
                      height: "100%",
                    }}
                  >
                    <img
                      src={centerImage}
                      alt={centerTitle}
                      draggable="false"
                      loading="eager"
                      fetchPriority="high"
                    />
                    <div className="lookbook-center-caption">
                      {centerSubtitle && (
                        <span
                          style={{
                            fontSize: "0.54rem",
                            fontWeight: 600,
                            letterSpacing: "0.14em",
                            textTransform: "uppercase",
                            color: "#d7ae68",
                            maxWidth: "100%",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {centerSubtitle}
                        </span>
                      )}
                      <span className="lookbook-center-name">
                        {centerTitle}
                      </span>
                      <span className="lookbook-center-cta">
                        <Eye size={12} aria-hidden="true" />
                        <span>{formatNpr(getItemPriceNpr(centerLook))}</span>
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
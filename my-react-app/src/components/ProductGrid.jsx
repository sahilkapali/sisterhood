import React, { useState, useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { SlidersHorizontal, RotateCcw } from "lucide-react";
import ProductCard from "./ProductCard.jsx";

export const FILTER_OPTIONS = [
  "All",
  "Women",
  "Men",
  "Accessories",
  "Footwear",
  "New Arrivals",
  "Signature",
];

function getProductKey(product, idx = 0) {
  return (
    product?.id ??
    product?.slug ??
    product?.productId ??
    product?._id ??
    `prod-${idx}`
  );
}

function getPriceNpr(product) {
  const num = Number(product?.priceNpr ?? product?.price ?? 0);
  return Number.isFinite(num) ? num : 0;
}

export default function ProductGrid({
  products = [],
  activeFilter,
  onFilterChange,
  onOpenProduct,
  onQuickView,
  onAddToBag,
  onToggleWishlist,
  isWishlisted,
  showFilterBar = true,
  limit = null,
}) {
  const [uncontrolledFilter, setUncontrolledFilter] = useState("All");
  const [sortBy, setSortBy] = useState("featured");
  const prefersReducedMotion = useReducedMotion();

  const currentFilter =
    activeFilter !== undefined ? activeFilter : uncontrolledFilter;

  const handleSelectFilter = (filter) => {
    if (activeFilter === undefined) {
      setUncontrolledFilter(filter);
    }
    onFilterChange?.(filter);
  };

  const filteredProducts = useMemo(() => {
    const active = (Array.isArray(products) ? products : []).filter(
      (item) => item && item.isActive !== false && item.archived !== true
    );

    const normalizedFilter = String(currentFilter || "All").trim().toLowerCase();

    let list = active;
    if (normalizedFilter && normalizedFilter !== "all") {
      list = active.filter((item) => {
        if (normalizedFilter === "new arrivals") {
          return Boolean(item.isNewArrival || item.isNew);
        }
        if (normalizedFilter === "signature" || normalizedFilter === "best sellers") {
          return Boolean(item.isBestSeller);
        }
        const targetCategory =
          normalizedFilter === "clothing"
            ? "women"
            : normalizedFilter === "heritage"
              ? "footwear"
              : normalizedFilter;
        return (
          String(item.category || "").trim().toLowerCase() === targetCategory
        );
      });
    }

    const sorted = [...list];
    if (sortBy === "price-asc") {
      sorted.sort((a, b) => getPriceNpr(a) - getPriceNpr(b));
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => getPriceNpr(b) - getPriceNpr(a));
    }

    return typeof limit === "number" && limit > 0
      ? sorted.slice(0, limit)
      : sorted;
  }, [products, currentFilter, sortBy, limit]);

  return (
    <div className="product-grid-module">
      {showFilterBar && (
        <div className="filter-toolbar">
          <div
            className="filter-pills-scroll"
            role="group"
            aria-label="Filter catalog"
          >
            {FILTER_OPTIONS.map((option) => {
              const isSelected =
                String(currentFilter).toLowerCase() === option.toLowerCase();
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={isSelected}
                  className={`filter-chip ${isSelected ? "is-active" : ""}`}
                  onClick={() => handleSelectFilter(option)}
                >
                  {option}
                </button>
              );
            })}
          </div>

          <div className="filter-sort-controls">
            <span
              className="results-count"
              aria-live="polite"
              aria-atomic="true"
            >
              {filteredProducts.length}{" "}
              {filteredProducts.length === 1 ? "PIECE" : "PIECES"}
            </span>
            <label className="sort-select-wrap">
              <SlidersHorizontal size={14} aria-hidden="true" />
              <select
                aria-label="Sort products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="featured">Curated Order</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </label>
          </div>
        </div>
      )}

      {filteredProducts.length === 0 ? (
        <div className="empty-catalog-state">
          <h3>No Atelier Pieces Match &ldquo;{currentFilter}&rdquo;</h3>
          <p>
            Reset your selection to explore the complete SISTERHOOD archive.
          </p>
          <button
            type="button"
            className="btn-primary-dark"
            onClick={() => handleSelectFilter("All")}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>RESET FILTERS</span>
          </button>
        </div>
      ) : (
        <motion.div
          layout={!prefersReducedMotion}
          className="products-grid-4"
        >
          {filteredProducts.map((product, idx) => {
            const productKey = getProductKey(product, idx);
            return (
              <ProductCard
                key={productKey}
                product={product}
                onOpenProduct={onOpenProduct}
                onQuickView={onQuickView}
                onAddToBag={onAddToBag}
                onToggleWishlist={onToggleWishlist}
                isWishlisted={
                  typeof isWishlisted === "function"
                    ? Boolean(isWishlisted(productKey))
                    : Boolean(isWishlisted)
                }
              />
            );
          })}
        </motion.div>
      )}
    </div>
  );
}
import React, { useState, useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { SlidersHorizontal, RotateCcw } from "lucide-react";
import ProductCard from "./ProductCard.jsx";

export const FILTER_OPTIONS = [
  "All",
  "Men",
  "Women",
  "Clothing",
  "Accessories",
  "Footwear",
  "New Arrivals",
  "Best Sellers",
];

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
    let list = Array.isArray(products) ? [...products] : [];

    if (currentFilter && currentFilter !== "All") {
      list = list.filter((item) => {
        if (currentFilter === "Men") return item.gender === "Men";
        if (currentFilter === "Women") return item.gender === "Women";
        if (currentFilter === "Clothing") return item.category === "Clothing";
        if (currentFilter === "Accessories")
          return item.category === "Accessories";
        if (currentFilter === "Footwear") return item.category === "Footwear";
        if (currentFilter === "New Arrivals") return Boolean(item.isNew);
        if (currentFilter === "Best Sellers")
          return Boolean(item.isBestSeller);
        return true;
      });
    }

    if (sortBy === "price-asc") {
      list.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    } else if (sortBy === "price-desc") {
      list.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    }

    return limit ? list.slice(0, limit) : list;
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
              const isSelected = currentFilter === option;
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
          {filteredProducts.map((product) => (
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
        </motion.div>
      )}
    </div>
  );
}
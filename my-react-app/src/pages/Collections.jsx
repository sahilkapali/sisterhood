import React, { useState, useEffect, useMemo } from "react";
import { Search, ArrowUpDown, X } from "lucide-react";
import ProductCard from "../components/ProductCard.jsx";
import LookbookMotionBackdrop from "../components/LookbookMotionBackdrop.jsx";

const CATEGORY_TABS = [
  "All",
  "Women",
  "Men",
  "Accessories",
  "Footwear",
  "Signature",
];

function getBannerImage(products = []) {
  const first = Array.isArray(products) ? products[0] : null;
  if (!first) return "";
  return first.image || first.images?.[0] || "";
}

function getPriceNpr(product) {
  const num = Number(product?.priceNpr ?? product?.price ?? 0);
  return Number.isFinite(num) ? num : 0;
}

function matchesCategory(product, filter) {
  if (!product || product.isActive === false || product.archived === true) {
    return false;
  }

  if (!filter || String(filter).trim().toLowerCase() === "all") {
    return true;
  }

  const normalizedFilter = String(filter).trim().toLowerCase();

  if (normalizedFilter === "signature") {
    return Boolean(
      product.isBestSeller ?? product.bestSeller ?? product.isSignature
    );
  }

  const targetCategory =
    normalizedFilter === "heritage" ? "footwear" : normalizedFilter;

  return String(product.category || "").trim().toLowerCase() === targetCategory;
}

export function Collections({
  products = [],
  initialFilter = "All",
  initialQuery = "",
  onOpenProduct,
  onQuickView,
  onAddToBag,
  onToggleWishlist,
  isWishlisted,
}) {
  const [selectedCategory, setSelectedCategory] = useState(
    initialFilter || "All"
  );
  const [searchQuery, setSearchQuery] = useState(initialQuery || "");
  const [sortBy, setSortBy] = useState("featured");

  useEffect(() => {
    setSelectedCategory(initialFilter || "All");
  }, [initialFilter]);

  useEffect(() => {
    setSearchQuery(initialQuery || "");
  }, [initialQuery]);

  const activeProducts = useMemo(
    () =>
      (Array.isArray(products) ? products : []).filter(
        (item) => item && item.isActive !== false && item.archived !== true
      ),
    [products]
  );

  const bannerImg = useMemo(
    () => getBannerImage(activeProducts),
    [activeProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = activeProducts.filter((item) => {
      if (!matchesCategory(item, selectedCategory)) return false;

      if (!q) return true;
      const haystack = [
        item.title,
        item.name,
        item.subtitle,
        item.slug,
        item.category,
        item.collection,
        item.description,
        item.composition,
        ...(Array.isArray(item.variants)
          ? item.variants.map((v) => v?.colorName)
          : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });

    const sorted = [...matched];
    if (sortBy === "price-asc") {
      sorted.sort((a, b) => getPriceNpr(a) - getPriceNpr(b));
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => getPriceNpr(b) - getPriceNpr(a));
    } else if (sortBy === "name-asc") {
      sorted.sort((a, b) =>
        String(a.title || a.name || "").localeCompare(
          String(b.title || b.name || "")
        )
      );
    }

    return sorted;
  }, [activeProducts, selectedCategory, searchQuery, sortBy]);

  const handleResetAll = () => {
    setSelectedCategory("All");
    setSearchQuery("");
    setSortBy("featured");
  };

  return (
    <div className="collections-page lookbook-shared-surface">
      <section className="collections-hero-banner" style={{ position: "relative" }}>
        <LookbookMotionBackdrop />
        {bannerImg && (
          <img
            src={bannerImg}
            alt="Sisterhood Full Archive"
            className="collections-banner-img"
            loading="lazy"
            decoding="async"
          />
        )}
        <div className="collections-banner-scrim" aria-hidden="true" />

        <div className="container collections-banner-content">
          <span className="eyebrow-gold">SISTERHOOD ATELIER ARCHIVE</span>
          <h1>
            {selectedCategory && selectedCategory !== "All"
              ? `${selectedCategory} Archive`
              : "Complete Atelier Archive"}
          </h1>
          <p>
            Explore every hand-finished piece across silk, cashmere, Patan brass,
            and artisan footwear crafted in the Kathmandu Valley.
          </p>

          <div className="collections-inline-search">
            <Search size={16} className="search-icon-gold" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search archive by piece, weave, or collection..."
              aria-label="Search archive"
            />
            {searchQuery && (
              <button
                type="button"
                className="clear-query-btn"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>

      <div
        className="container collections-main-container"
        style={{ position: "relative", zIndex: 1 }}
      >
        <div className="filter-toolbar">
          <div
            className="filter-pills-scroll"
            role="tablist"
            aria-label="Archive categories"
          >
            {CATEGORY_TABS.map((cat) => {
              const isActive =
                String(selectedCategory).toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`filter-chip ${isActive ? "is-active" : ""}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat === "All" ? "Full Archive" : cat}
                </button>
              );
            })}
          </div>

          <div className="filter-sort-controls">
            <span className="results-count">
              {filteredProducts.length}{" "}
              {filteredProducts.length === 1 ? "PIECE" : "PIECES"}
            </span>

            <label className="sort-select-wrap">
              <ArrowUpDown size={13} aria-hidden="true" />
              <span className="sr-only">Sort archive</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="featured">Curated Order</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name-asc">Name: A to Z</option>
              </select>
            </label>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="empty-catalog-state">
            <h3>No pieces match this filter</h3>
            <p>
              Try switching back to the Full Archive or clearing your search
              term.
            </p>
            <button
              type="button"
              className="btn-primary-gold"
              onClick={handleResetAll}
            >
              Show Full Archive
            </button>
          </div>
        ) : (
          <div className="products-grid-4">
            {filteredProducts.map((product) => {
              const productKey = product.id || product.slug || product.productId;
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
                      : false
                  }
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Collections;
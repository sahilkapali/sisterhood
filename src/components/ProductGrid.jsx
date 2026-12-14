import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { SlidersHorizontal, RotateCcw } from 'lucide-react';
import ProductCard from './ProductCard.jsx';

const FILTER_OPTIONS = [
  'All',
  'Men',
  'Women',
  'Clothing',
  'Accessories',
  'Footwear',
  'New Arrivals',
  'Best Sellers'
];

export default function ProductGrid({
  products = [],
  activeFilter = 'All',
  onFilterChange,
  onOpenProduct,
  onQuickView,
  onAddToBag,
  onToggleWishlist,
  isWishlisted,
  showFilterBar = true,
  limit = null
}) {
  const [internalFilter, setInternalFilter] = useState(activeFilter);
  const [sortBy, setSortBy] = useState('featured');

  useEffect(() => {
    setInternalFilter(activeFilter);
  }, [activeFilter]);

  const handleSelectFilter = (filter) => {
    setInternalFilter(filter);
    if (onFilterChange) onFilterChange(filter);
  };

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (internalFilter !== 'All') {
      list = list.filter((item) => {
        if (internalFilter === 'Men') return item.gender === 'Men';
        if (internalFilter === 'Women') return item.gender === 'Women';
        if (internalFilter === 'Clothing') return item.category === 'Clothing';
        if (internalFilter === 'Accessories') return item.category === 'Accessories';
        if (internalFilter === 'Footwear') return item.category === 'Footwear';
        if (internalFilter === 'New Arrivals') return Boolean(item.isNew);
        if (internalFilter === 'Best Sellers') return Boolean(item.isBestSeller);
        return true;
      });
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    }

    return limit ? list.slice(0, limit) : list;
  }, [products, internalFilter, sortBy, limit]);

  return (
    <div className="product-grid-module">
      {showFilterBar && (
        <div className="filter-toolbar">
          <div className="filter-pills-scroll" role="tablist" aria-label="Filter catalog">
            {FILTER_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={internalFilter === option}
                className={`filter-chip ${internalFilter === option ? 'is-active' : ''}`}
                onClick={() => handleSelectFilter(option)}
              >
                {option}
              </button>
            ))}
          </div>

          <div className="filter-sort-controls">
            <span className="results-count">{filteredProducts.length} PIECES</span>
            <label className="sort-select-wrap">
              <SlidersHorizontal size={14} />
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
          <h3>No Atelier Pieces Match &ldquo;{internalFilter}&rdquo;</h3>
          <p>Reset your selection to explore the complete SISTERHOOD archive.</p>
          <button
            type="button"
            className="btn-primary-dark"
            onClick={() => handleSelectFilter('All')}
          >
            <RotateCcw size={15} />
            <span>RESET FILTERS</span>
          </button>
        </div>
      ) : (
        <motion.div layout className="products-grid-4">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onOpenProduct={onOpenProduct}
              onQuickView={onQuickView}
              onAddToBag={onAddToBag}
              onToggleWishlist={onToggleWishlist}
              isWishlisted={
                typeof isWishlisted === 'function' ? Boolean(isWishlisted(product.id)) : false
              }
            />
          ))}
        </motion.div>
      )}
    </div>
  );
}
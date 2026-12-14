import React, { useState, useMemo, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X, ShoppingBag, ArrowUpRight } from 'lucide-react';
import { formatNpr } from '../utils/formatPrice.js';

const QUICK_KEYWORDS = ['Gown', 'Overcoat', 'Bag', 'Boot', 'Tuxedo', 'Silk'];

export default function SearchOverlay({
  isOpen,
  onClose,
  products = [],
  onSelectProduct,
  onAddToBag
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.gender || '').toLowerCase().includes(q) ||
        (p.collection || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
    );
  }, [products, query]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="search-overlay-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="search-overlay-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Search SISTERHOOD Catalog"
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.35 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="container">
              <div className="search-top-bar">
                <div className="search-input-box">
                  <Search size={22} className="search-icon-gold" />
                  <input
                    ref={inputRef}
                    type="search"
                    placeholder="Search by silhouette, category (Accessories, Footwear, Clothing), or name..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Search SISTERHOOD catalog"
                  />
                  {query && (
                    <button
                      type="button"
                      className="clear-query-btn"
                      onClick={() => setQuery('')}
                      aria-label="Clear search query"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  className="modal-close-btn light-border"
                  aria-label="Close search"
                  onClick={onClose}
                >
                  <X size={22} />
                </button>
              </div>

              <div className="search-quick-tags">
                <span>TRENDING QUERIES:</span>
                {QUICK_KEYWORDS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className="quick-tag-chip"
                    onClick={() => setQuery(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              <div className="search-results-area">
                <div className="search-results-meta">
                  <span>
                    {query.trim()
                      ? `${matches.length} ${matches.length === 1 ? 'RESULT' : 'RESULTS'} FOR "${query.trim()}"`
                      : 'FEATURED SISTERHOOD ATELIER SELECTIONS'}
                  </span>
                </div>

                {matches.length === 0 ? (
                  <div className="search-empty-state">
                    <h3>No Matching Creations Found</h3>
                    <p>
                      Try searching for another silhouette such as <strong>Gown</strong>,{' '}
                      <strong>Overcoat</strong>, <strong>Bag</strong>, or <strong>Boot</strong>.
                    </p>
                    <button
                      type="button"
                      className="btn-primary-gold"
                      onClick={() => setQuery('')}
                    >
                      SHOW FEATURED PIECES
                    </button>
                  </div>
                ) : (
                  <div className="search-results-grid">
                    {matches.map((item) => (
                      <div key={item.id} className="search-result-card">
                        <button
                          type="button"
                          className="search-result-img-wrap"
                          onClick={() => onSelectProduct(item)}
                        >
                          <img src={item.image || item.images?.[0]} alt={item.name} />
                        </button>
                        <div className="search-result-info">
                          <span className="result-cat">
                            {item.gender} • {item.category}
                          </span>
                          <h4>
                            <button type="button" onClick={() => onSelectProduct(item)}>
                              {item.name}
                            </button>
                          </h4>
                          <div className="result-bottom">
                            <span className="result-price">{formatNpr(item.price)}</span>
                            <div className="result-btns">
                              <button
                                type="button"
                                className="mini-icon-action"
                                title="Add to Bag"
                                onClick={() => onAddToBag(item)}
                              >
                                <ShoppingBag size={14} />
                              </button>
                              <button
                                type="button"
                                className="mini-icon-action"
                                title="Open Details"
                                onClick={() => onSelectProduct(item)}
                              >
                                <ArrowUpRight size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
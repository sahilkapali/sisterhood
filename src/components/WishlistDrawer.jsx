import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Heart, ShoppingBag, Trash2 } from 'lucide-react';

export default function WishlistDrawer({
  isOpen,
  onClose,
  wishlistIds,
  products,
  onRemove,
  onMoveToBag,
  onOpenProduct
}) {
  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.aside
            className="side-drawer wishlist-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Saved Wishlist"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-header">
              <div>
                <span className="eyebrow-gold">PERSONAL ARCHIVE</span>
                <h2 className="drawer-title">WISHLIST ({savedProducts.length})</h2>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                aria-label="Close wishlist"
                onClick={onClose}
              >
                <X size={20} />
              </button>
            </div>

            <div className="drawer-body">
              {savedProducts.length === 0 ? (
                <div className="drawer-empty-state">
                  <Heart size={36} strokeWidth={1.3} />
                  <h3>Your Wishlist is Empty</h3>
                  <p>
                    Bookmark silhouettes, handbags, and footwear across the runway to curate your
                    private selection.
                  </p>
                </div>
              ) : (
                <div className="wishlist-list">
                  {savedProducts.map((product) => (
                    <div key={product.id} className="wishlist-item-row">
                      <button
                        type="button"
                        className="wishlist-thumb-btn"
                        onClick={() => onOpenProduct(product)}
                      >
                        <img src={product.image} alt={product.name} />
                      </button>

                      <div className="wishlist-item-info">
                        <span className="wishlist-cat">
                          {product.gender} • {product.category}
                        </span>
                        <button
                          type="button"
                          className="wishlist-item-title"
                          onClick={() => onOpenProduct(product)}
                        >
                          {product.name}
                        </button>
                        <span className="wishlist-item-price">
                          ${product.price.toLocaleString()}
                        </span>

                        <div className="wishlist-item-actions">
                          <button
                            type="button"
                            className="btn-primary-dark compact"
                            onClick={() => onMoveToBag(product)}
                          >
                            <ShoppingBag size={13} />
                            <span>MOVE TO BAG</span>
                          </button>
                          <button
                            type="button"
                            className="remove-item-btn"
                            aria-label={`Remove ${product.name} from wishlist`}
                            onClick={() => onRemove(product.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
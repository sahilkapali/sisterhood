import React from 'react';
import { Sparkles } from 'lucide-react';
import OrbitalCarousel from '../components/OrbitalCarousel.jsx';
import ProductGrid from '../components/ProductGrid.jsx';

const LOOKBOOK_BACKDROPS = [
  '/assets/lookbook/patan-courtyard-bg.webp',
  '/assets/lookbook/bhaktapur-courtyard-bg.webp',
  '/assets/lookbook/valley-terrace-bg.webp',
  '/assets/lookbook/himalayan-dusk-bg.webp',
];

export default function Home({
  products = [],
  activeFilter = 'All',
  onFilterChange,
  onOpenProduct,
  onQuickView,
  onAddToBag,
  onToggleWishlist,
  isWishlisted,
}) {
  return (
    <div className="ml-page home-luxury-flow">
      {/* 1. Interactive 360° Lookbook */}
      <div id="maison-heritage">
        <OrbitalCarousel
          products={products}
          onQuickView={onQuickView}
          backdropImages={LOOKBOOK_BACKDROPS}
        />
      </div>

      {/* 2. Collections Section */}
      <section
        id="home-collections"
        className="home-collections-section"
        style={{ scrollMarginTop: '84px' }}
        aria-labelledby="home-collections-heading"
      >
        <div className="container">
          <div className="section-header-row">
            <div>
              <span className="eyebrow-gold">
                <Sparkles size={13} /> KATHMANDU &amp; PATAN ATELIER ARCHIVE
              </span>
              <h2 id="home-collections-heading" className="section-title">
                SISTERHOOD COLLECTIONS
              </h2>
            </div>
          </div>

          <ProductGrid
            products={products}
            activeFilter={activeFilter}
            onFilterChange={onFilterChange}
            onOpenProduct={onOpenProduct}
            onQuickView={onQuickView}
            onAddToBag={onAddToBag}
            onToggleWishlist={onToggleWishlist}
            isWishlisted={isWishlisted}
            showFilterBar={true}
          />
        </div>
      </section>
    </div>
  );
}
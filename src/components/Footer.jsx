import React, { useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";

export default function Footer({ onNavigateCollections, onNavigate }) {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleCollectionClick = (category) => {
    if (typeof onNavigateCollections === "function") {
      onNavigateCollections(category);
      return;
    }
    if (typeof onNavigate === "function") {
      onNavigate("collections", { filter: category });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer id="maison-footer" className="ml-footer">
      <div className="ml-dhaka-divider" />
      <div className="ml-container ml-footer-grid">
        <div className="ml-footer-brand">
          <h3 className="ml-brand-title">SISTERHOOD</h3>
          <p className="ml-body-text" style={{ marginTop: "0.85rem" }}>
            Contemporary Nepali luxury rooted in hand-loomed silk, Himalayan cashmere, and sand-cast Patan brass craftsmanship.
          </p>
        </div>

        <div className="ml-footer-col">
          <h4>Collections</h4>
          <button type="button" onClick={() => handleCollectionClick("Women")}>
            Women - Zari &amp; Silk
          </button>
          <button type="button" onClick={() => handleCollectionClick("Men")}>
            Men - Kathmandu Tailoring
          </button>
          <button type="button" onClick={() => handleCollectionClick("Accessories")}>
            Patan Brass &amp; Leather
          </button>
          <button type="button" onClick={() => handleCollectionClick("Footwear")}>
            Artisan Footwear
          </button>
        </div>

        <div className="ml-footer-col">
          <h4>Boutiques</h4>
          <p>Durbar Marg Flagship, Kathmandu</p>
          <p>Patan Dhoka Studio, Lalitpur</p>
          <p>Private Appointments: atelier@sisterhood.com.np</p>
        </div>

        <div className="ml-footer-col">
          <h4>Atelier Dispatch</h4>
          <p>Receive private previews of seasonal runway drops and limited artisan editions.</p>
          <form onSubmit={handleSubmit} className="ml-newsletter-form">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              aria-label="Email address"
              required
            />
            <button type="submit" className="ml-btn ml-btn-primary">
              {subscribed ? <Check size={16} /> : <ArrowUpRight size={16} />}
            </button>
          </form>
        </div>
      </div>

      <div className="ml-container ml-footer-bottom">
        <span>© 2026 SISTERHOOD - Kathmandu, Nepal. All Rights Reserved.</span>
        <span>Handcrafted in the Kathmandu Valley</span>
      </div>
    </footer>
  );
}
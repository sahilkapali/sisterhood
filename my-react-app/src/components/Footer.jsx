import React, { useState } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  MapPin,
  Mail,
  Sparkles,
} from "lucide-react";

const COLLECTION_LINKS = [
  { label: "Women - Zari & Silk", filter: "Women" },
  { label: "Men - Kathmandu Tailoring", filter: "Men" },
  { label: "Patan Brass & Leather", filter: "Accessories" },
  { label: "Artisan Footwear", filter: "Footwear" },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Footer({
  onNavigate,
  onSelectCollection,
  onShowToast,
  onOpenFeedback,
}) {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleCollectionClick = (filter) => {
    if (typeof onSelectCollection === "function") {
      onSelectCollection(filter);
    } else {
      onNavigate?.("collections", { filter });
    }
  };

  const handleDispatchSubmit = (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      onShowToast?.("Please enter a valid email address for Atelier Dispatch.");
      return;
    }
    setSubscribed(true);
    setEmail("");
    onShowToast?.("Subscribed to Sisterhood Atelier Dispatch.");
  };

  return (
    <>
      <style>{`
        .ml-footer-sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }
        .ml-footer-copy {
          line-height: 1.65;
          color: rgba(250, 247, 242, 0.78);
          font-size: 0.85rem;
          margin-top: 0.35rem;
        }
        .ml-footer-nav-pills {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-top: 0.65rem;
        }
        .ml-footer-pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 30px;
          padding: 0.25rem 0.75rem;
          border-radius: 999px;
          border: 1px solid rgba(215, 174, 104, 0.32);
          background-color: rgba(250, 247, 242, 0.04);
          color: rgba(250, 247, 242, 0.85);
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          transition: border-color 0.2s ease, color 0.2s ease, background-color 0.2s ease;
        }
        .ml-footer-pill:hover {
          border-color: #d7ae68;
          background-color: rgba(215, 174, 104, 0.16);
          color: #d7ae68;
        }
        .ml-footer-link-btn {
          display: inline-flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
          width: 100%;
          max-width: 245px;
          padding-block: 0.22rem;
          transition: color 0.2s ease, transform 0.2s ease;
        }
        .ml-footer-link-btn:hover {
          color: #d7ae68 !important;
          transform: translateX(3px);
        }
        .ml-footer-detail {
          display: flex;
          align-items: flex-start;
          gap: 0.55rem;
          line-height: 1.5;
          font-size: 0.84rem;
          color: rgba(250, 247, 242, 0.82);
        }
        .ml-footer-icon {
          color: #d7ae68;
          flex-shrink: 0;
          margin-top: 0.22rem;
        }
        .ml-footer-mail:hover {
          color: #d7ae68;
        }
        .ml-footer-dispatch-form {
          display: flex;
          align-items: stretch;
          gap: 0.45rem;
          margin-top: 0.5rem;
          width: 100%;
        }
        .ml-footer-dispatch-input {
          flex: 1;
          min-width: 0;
          height: 42px;
          padding: 0 0.85rem;
          background-color: #211c19;
          border: 1px solid rgba(250, 247, 242, 0.18);
          color: #faf7f2;
          font-size: 0.84rem;
        }
        .ml-footer-dispatch-input::placeholder {
          color: rgba(250, 247, 242, 0.48);
        }
        .ml-footer-dispatch-input:focus {
          outline: none;
          border-color: #d7ae68;
        }
        .ml-footer-dispatch-btn {
          width: 44px;
          min-width: 44px;
          height: 42px;
          background-color: #d7ae68;
          color: #151210;
          border: 1px solid #d7ae68;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.18s ease;
        }
        .ml-footer-dispatch-btn:hover {
          background-color: #ffffff;
          border-color: #ffffff;
          transform: translateY(-1px);
        }
        .ml-footer-dispatch-btn.is-subscribed {
          background-color: #265c3b;
          border-color: #3b8256;
          color: #ffffff;
        }
        .ml-dispatch-status {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          margin-top: 0.4rem;
          font-size: 0.74rem;
          color: #d7ae68;
        }
        .ml-footer-bottom-right {
          display: inline-flex;
          align-items: center;
          gap: 1.1rem;
          flex-wrap: wrap;
        }
        .ml-footer-craft-note {
          color: #d7ae68;
          letter-spacing: 0.04em;
        }
      `}</style>

      <footer id="maison-footer" className="ml-footer">
        <div className="container">
          <div className="ml-dhaka-divider" aria-hidden="true" />

          <div className="ml-footer-grid">
            <div className="ml-footer-col">
              <div>
                <strong className="ml-brand-title">SISTERHOOD</strong>
                <span className="ml-heritage-tag">
                  KATHMANDU • PATAN • LALITPUR
                </span>
              </div>

              <p className="ml-footer-copy">
                Contemporary Nepali luxury rooted in hand-loomed silk, Himalayan
                cashmere, and sand-cast Patan brass craftsmanship.
              </p>

              <div className="ml-footer-nav-pills">
                <button
                  type="button"
                  className="ml-footer-pill"
                  onClick={() => onNavigate?.("home")}
                >
                  Home
                </button>
                <button
                  type="button"
                  className="ml-footer-pill"
                  onClick={() =>
                    onNavigate?.("home", { scrollTarget: "home-collections" })
                  }
                >
                  Featured
                </button>
                <button
                  type="button"
                  className="ml-footer-pill"
                  onClick={() => onNavigate?.("about")}
                >
                  About Us
                </button>
                <button
                  type="button"
                  className="ml-footer-pill"
                  onClick={() => onOpenFeedback?.()}
                >
                  Feedback
                </button>
              </div>
            </div>

            <div className="ml-footer-col">
              <h4>Collections</h4>
              {COLLECTION_LINKS.map((item) => (
                <button
                  key={item.filter}
                  type="button"
                  className="ml-footer-link-btn"
                  onClick={() => handleCollectionClick(item.filter)}
                >
                  <span>{item.label}</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </button>
              ))}
            </div>

            <div className="ml-footer-col">
              <h4>Boutiques</h4>
              <div className="ml-footer-detail">
                <MapPin
                  size={14}
                  className="ml-footer-icon"
                  aria-hidden="true"
                />
                <span>Durbar Marg Flagship, Kathmandu</span>
              </div>
              <div className="ml-footer-detail">
                <MapPin
                  size={14}
                  className="ml-footer-icon"
                  aria-hidden="true"
                />
                <span>Patan Dhoka Studio, Lalitpur</span>
              </div>
              <a
                href="mailto:atelier@sisterhood.com.np"
                className="ml-footer-detail ml-footer-mail"
              >
                <Mail
                  size={14}
                  className="ml-footer-icon"
                  aria-hidden="true"
                />
                <span>Private Appointments: atelier@sisterhood.com.np</span>
              </a>
            </div>

            <div className="ml-footer-col">
              <h4>Atelier Dispatch</h4>
              <p className="ml-footer-copy">
                Receive private previews of seasonal runway drops and limited
                artisan editions.
              </p>

              <form
                className="ml-footer-dispatch-form"
                onSubmit={handleDispatchSubmit}
                noValidate
              >
                <label
                  htmlFor="footer-dispatch-email"
                  className="ml-footer-sr-only"
                >
                  Email address for Atelier Dispatch
                </label>
                <input
                  id="footer-dispatch-email"
                  type="email"
                  className="ml-footer-dispatch-input"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (subscribed) setSubscribed(false);
                  }}
                  placeholder="Enter your email"
                  autoComplete="email"
                />
                <button
                  type="submit"
                  className={`ml-footer-dispatch-btn ${
                    subscribed ? "is-subscribed" : ""
                  }`}
                  aria-label="Subscribe to Atelier Dispatch"
                >
                  {subscribed ? (
                    <Check size={16} aria-hidden="true" />
                  ) : (
                    <ArrowUpRight size={16} aria-hidden="true" />
                  )}
                </button>
              </form>

              {subscribed && (
                <span className="ml-dispatch-status" role="status">
                  <Sparkles size={12} aria-hidden="true" />
                  <span>You&apos;re on the private dispatch list.</span>
                </span>
              )}
            </div>
          </div>

          <div className="ml-footer-bottom">
            <span>
              © 2026 SISTERHOOD - Kathmandu, Nepal. All Rights Reserved.
            </span>

            <div className="ml-footer-bottom-right">
              <span className="ml-footer-craft-note">
                Handcrafted in the Kathmandu Valley
              </span>
              <button
                type="button"
                className="back-to-top-btn"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                aria-label="Back to top"
              >
                <ArrowUp size={13} aria-hidden="true" />
                <span>Back to Top</span>
              </button>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
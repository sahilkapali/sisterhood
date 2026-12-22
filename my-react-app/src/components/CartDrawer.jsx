import React, { useState, useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  QrCode,
  Wallet,
  Banknote,
} from "lucide-react";
import { formatNpr } from "../utils/formatPrice.js";
import { apiRequest } from "../utils/api.js";

const VALLEY_DISTRICTS = ["Kathmandu", "Lalitpur", "Bhaktapur"];
const OUTSIDE_VALLEY_DISTRICTS = [
  "Pokhara (Kaski)",
  "Chitwan (Bharatpur)",
  "Butwal (Rupandehi)",
  "Biratnagar (Morang)",
  "Dharan (Sunsari)",
  "Other District",
];

// Mapped to backend Order schema paymentMethod enum:
// ["cod", "esewa_sandbox", "khalti_sandbox"]
const PAYMENT_OPTIONS = [
  { id: "cod", label: "Cash on Delivery", icon: Banknote },
  { id: "esewa_sandbox", label: "eSewa", icon: Wallet },
  { id: "khalti_sandbox", label: "Khalti", icon: Wallet },
  { id: "fonepay_sandbox", label: "Fonepay QR", icon: QrCode },
];

const SURFACE_BG = "#14110f";
const SURFACE_ELEVATED = "#1d1815";
const TEXT_PRIMARY = "#f5efe6";
const TEXT_MUTED = "rgba(245, 239, 230, 0.74)";
const GOLD_ACCENT = "#d7ae68";
const GOLD_DARK_TEXT = "#14110f";
const BORDER_SUBTLE = "rgba(215, 174, 104, 0.24)";

const fieldStyle = {
  width: "100%",
  minHeight: "40px",
  padding: "10px 12px",
  fontSize: "0.84rem",
  borderRadius: "6px",
  border: `1px solid ${BORDER_SUBTLE}`,
  background: SURFACE_ELEVATED,
  color: TEXT_PRIMARY,
  outline: "none",
  boxSizing: "border-box",
};

const labelStyle = {
  fontSize: "0.72rem",
  fontWeight: 600,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: GOLD_ACCENT,
};

function isValidNepalPhone(raw) {
  const cleaned = raw.replace(/[\s()-]/g, "");
  return /^(\+977)?9[6-8]\d{8}$/.test(cleaned) || /^0?1\d{6,7}$/.test(cleaned);
}

function getItemKey(item) {
  return (
    item.variantKey ||
    `${item._id || item.id || item.slug}__${item.size || "M"}__${
      item.shade || item.color || item.colorName || "Noir"
    }`
  );
}

function mapPaymentMethodForApi(method) {
  if (method === "esewa_sandbox") return "esewa_sandbox";
  if (method === "khalti_sandbox") return "khalti_sandbox";
  return "cod";
}

export default function CartDrawer({
  isOpen,
  onClose,
  items = [],
  subtotal = 0,
  user = null,
  onRequireAuth,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderConfirmed,
}) {
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [zone, setZone] = useState("valley"); // 'valley' | 'outside'
  const [district, setDistrict] = useState("Kathmandu");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [paymentRef, setPaymentRef] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);

  const drawerRef = useRef(null);
  const closeBtnRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) {
      setCheckoutError("");
      return;
    }

    const previousFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 60);

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose?.();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (user?.name) {
      setCustomerName((prev) => prev || user.name);
    }
    const userPhone = user?.phone || user?.shippingAddress?.phone;
    if (userPhone) {
      setPhone((prev) => prev || userPhone);
    }
  }, [user]);

  const handleZoneChange = (nextZone) => {
    setZone(nextZone);
    if (nextZone === "valley") {
      if (!VALLEY_DISTRICTS.includes(district)) {
        setDistrict("Kathmandu");
      }
    } else if (!OUTSIDE_VALLEY_DISTRICTS.includes(district)) {
      setDistrict("Pokhara (Kaski)");
    }
  };

  const deliveryFee = useMemo(() => {
    if (items.length === 0) return 0;
    if (zone === "valley") {
      return subtotal >= 15000 ? 0 : 150;
    }
    return subtotal >= 25000 ? 0 : 350;
  }, [items.length, zone, subtotal]);

  const freeShippingThreshold = zone === "valley" ? 15000 : 25000;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const grandTotal = subtotal + deliveryFee;
  const totalCount = items.reduce((acc, i) => acc + i.quantity, 0);

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0 || placingOrder) return;

    const trimmedName = customerName.trim();
    const trimmedPhone = phone.trim();
    const trimmedAddress = address.trim();

    if (!trimmedName || !trimmedPhone || !trimmedAddress) {
      setCheckoutError("Please complete your name, phone number, and address.");
      return;
    }

    if (!isValidNepalPhone(trimmedPhone)) {
      setCheckoutError(
        "Enter a valid Nepal mobile number (e.g. 98XXXXXXXX or +97798XXXXXXXX)."
      );
      return;
    }

    setCheckoutError("");

    const deliveryZone =
      zone === "outside" ? "outside_valley" : "kathmandu_valley";

    const draftOrder = {
      customerName: trimmedName,
      phone: trimmedPhone,
      zone,
      deliveryZone,
      district,
      address: trimmedAddress,
      paymentMethod: mapPaymentMethodForApi(paymentMethod),
      paymentRef: paymentRef.trim(),
      deliveryFee,
      grandTotal,
    };

    if (!user) {
      onRequireAuth?.(draftOrder);
      return;
    }

    setPlacingOrder(true);

    try {
      const payload = {
        items: items.map((item) => ({
          productId: item.productId || item._id || undefined,
          slug: item.slug || item.id,
          title: item.name || item.title,
          colorName: item.shade || item.color || item.colorName || "",
          size: item.size || "M",
          quantity: Math.max(1, Number(item.quantity) || 1),
        })),
        deliveryZone,
        paymentMethod: mapPaymentMethodForApi(paymentMethod),
        shippingAddress: {
          fullName: trimmedName,
          phone: trimmedPhone,
          city: district,
          addressLine: trimmedAddress,
        },
      };

      const data = await apiRequest("/orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      const createdOrder = data?.order;
      const orderNum = createdOrder?.orderNumber || "SH-CONFIRMED";

      setAddress("");
      setPaymentRef("");
      onClearCart?.();
      onClose?.();
      onOrderConfirmed?.(orderNum, createdOrder);
    } catch (err) {
      if (err?.status === 401) {
        setCheckoutError("Your session expired. Please log in again.");
        onRequireAuth?.(draftOrder);
      } else {
        setCheckoutError(err?.message || "Failed to place order.");
      }
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.12 : 0.2 }}
          onClick={onClose}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: "var(--z-drawer, 1250)",
            backgroundColor: "rgba(0, 0, 0, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <motion.aside
            ref={drawerRef}
            className="drawer-panel cart-drawer-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping Bag"
            initial={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
            animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
            transition={
              prefersReducedMotion
                ? { duration: 0.12 }
                : { type: "spring", damping: 30, stiffness: 300 }
            }
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "440px",
              height: "100dvh",
              backgroundColor: SURFACE_BG,
              color: TEXT_PRIMARY,
              borderLeft: `1px solid ${BORDER_SUBTLE}`,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              boxShadow: "-12px 0 36px rgba(0, 0, 0, 0.45)",
            }}
          >
            {/* Header */}
            <div
              className="drawer-header"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "18px 20px",
                borderBottom: `1px solid ${BORDER_SUBTLE}`,
                backgroundColor: SURFACE_BG,
                flexShrink: 0,
              }}
            >
              <div>
                <span
                  className="drawer-eyebrow"
                  style={{
                    display: "block",
                    fontSize: "0.7rem",
                    letterSpacing: "0.14em",
                    color: GOLD_ACCENT,
                    marginBottom: "2px",
                  }}
                >
                  SISTERHOOD ATELIER
                </span>
                <h2
                  className="drawer-title"
                  style={{
                    margin: 0,
                    fontSize: "1.15rem",
                    fontWeight: 500,
                    color: TEXT_PRIMARY,
                  }}
                >
                  Shopping Bag ({totalCount})
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="icon-close-btn"
                onClick={onClose}
                aria-label="Close shopping bag"
                style={{
                  minWidth: "40px",
                  minHeight: "40px",
                  width: "40px",
                  height: "40px",
                  borderRadius: "50%",
                  border: `1px solid ${BORDER_SUBTLE}`,
                  background: SURFACE_ELEVATED,
                  color: TEXT_PRIMARY,
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {items.length === 0 ? (
              <div
                className="drawer-empty-state"
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  padding: "32px 24px",
                  gap: "12px",
                }}
              >
                <div
                  className="empty-icon-ring"
                  style={{
                    width: "52px",
                    height: "52px",
                    borderRadius: "50%",
                    border: `1px solid ${BORDER_SUBTLE}`,
                    display: "grid",
                    placeItems: "center",
                    color: GOLD_ACCENT,
                  }}
                >
                  <ShoppingBag size={22} aria-hidden="true" />
                </div>
                <h3
                  style={{
                    margin: 0,
                    fontSize: "1.05rem",
                    color: TEXT_PRIMARY,
                  }}
                >
                  Your bag is currently empty
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.84rem",
                    color: TEXT_MUTED,
                    maxWidth: "280px",
                    lineHeight: 1.5,
                  }}
                >
                  Explore Kathmandu &amp; Patan crafted pieces across Silk,
                  Cashmere, and Heritage silhouettes.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    marginTop: "6px",
                    minHeight: "40px",
                    padding: "11px 20px",
                    borderRadius: "6px",
                    border: "none",
                    background: GOLD_ACCENT,
                    color: GOLD_DARK_TEXT,
                    fontWeight: 600,
                    fontSize: "0.78rem",
                    letterSpacing: "0.1em",
                    cursor: "pointer",
                  }}
                >
                  EXPLORE COLLECTIONS
                </button>
              </div>
            ) : (
              <>
                <div
                  style={{
                    padding: "8px 20px",
                    backgroundColor: SURFACE_ELEVATED,
                    borderBottom: `1px solid ${BORDER_SUBTLE}`,
                    fontSize: "0.76rem",
                    color:
                      remainingForFreeShipping === 0
                        ? GOLD_ACCENT
                        : TEXT_MUTED,
                    flexShrink: 0,
                  }}
                >
                  {remainingForFreeShipping === 0
                    ? `Complimentary ${
                        zone === "valley" ? "Kathmandu Valley" : "Nepal"
                      } delivery unlocked`
                    : `Add ${formatNpr(
                        remainingForFreeShipping
                      )} more for complimentary ${
                        zone === "valley" ? "Valley" : "outside-Valley"
                      } delivery`}
                </div>

                {/* Scrollable Items + Checkout Form */}
                <div
                  className="drawer-body cart-items-scroll"
                  style={{
                    flex: 1,
                    overflowY: "auto",
                    padding: "16px 20px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                  }}
                >
                  {items.map((item, index) => {
                    const itemKey = getItemKey(item);
                    const displayShade = item.shade || item.color || item.colorName;

                    return (
                      <div
                        key={`${itemKey}-${index}`}
                        className="cart-item-row"
                        style={{
                          display: "flex",
                          gap: "12px",
                          paddingBottom: "14px",
                          borderBottom:
                            "1px solid rgba(215, 174, 104, 0.14)",
                        }}
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          width={68}
                          height={84}
                          loading="lazy"
                          decoding="async"
                          className="cart-item-img"
                          style={{
                            width: "68px",
                            height: "84px",
                            objectFit: "cover",
                            borderRadius: "6px",
                            flexShrink: 0,
                            background: SURFACE_ELEVATED,
                          }}
                        />
                        <div
                          className="cart-item-info"
                          style={{ flex: 1, minWidth: 0 }}
                        >
                          <div
                            className="cart-item-top"
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "flex-start",
                              gap: "8px",
                            }}
                          >
                            <h4
                              style={{
                                margin: 0,
                                fontSize: "0.9rem",
                                fontWeight: 500,
                                color: TEXT_PRIMARY,
                              }}
                            >
                              {item.name}
                            </h4>
                            <button
                              type="button"
                              onClick={() => onRemoveItem?.(itemKey)}
                              aria-label={`Remove ${item.name}`}
                              style={{
                                minWidth: "36px",
                                minHeight: "36px",
                                background: "transparent",
                                border: "none",
                                color: TEXT_MUTED,
                                cursor: "pointer",
                                padding: "2px",
                                display: "grid",
                                placeItems: "center",
                                flexShrink: 0,
                              }}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          </div>
                          <p
                            className="cart-item-meta"
                            style={{
                              margin: "4px 0 8px",
                              fontSize: "0.76rem",
                              color: TEXT_MUTED,
                            }}
                          >
                            Size:{" "}
                            <strong style={{ color: TEXT_PRIMARY }}>
                              {item.size || "M"}
                            </strong>
                            {displayShade ? ` • ${displayShade}` : ""}
                            {item.category ? ` • ${item.category}` : ""}
                          </p>
                          <div
                            className="cart-item-bottom"
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                            }}
                          >
                            <div
                              className="qty-stepper"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "8px",
                                padding: "2px 6px",
                                borderRadius: "6px",
                                border: `1px solid ${BORDER_SUBTLE}`,
                                background: SURFACE_ELEVATED,
                                fontSize: "0.8rem",
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity?.(itemKey, -1)}
                                aria-label={`Decrease quantity for ${item.name}`}
                                style={{
                                  minWidth: "32px",
                                  minHeight: "32px",
                                  background: "transparent",
                                  border: "none",
                                  color: TEXT_PRIMARY,
                                  cursor: "pointer",
                                  display: "grid",
                                  placeItems: "center",
                                  padding: 0,
                                }}
                              >
                                <Minus size={13} aria-hidden="true" />
                              </button>
                              <span>{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity?.(itemKey, 1)}
                                aria-label={`Increase quantity for ${item.name}`}
                                style={{
                                  minWidth: "32px",
                                  minHeight: "32px",
                                  background: "transparent",
                                  border: "none",
                                  color: TEXT_PRIMARY,
                                  cursor: "pointer",
                                  display: "grid",
                                  placeItems: "center",
                                  padding: 0,
                                }}
                              >
                                <Plus size={13} aria-hidden="true" />
                              </button>
                            </div>
                            <span
                              className="cart-item-price"
                              style={{
                                fontSize: "0.88rem",
                                fontWeight: 600,
                                color: GOLD_ACCENT,
                              }}
                            >
                              {formatNpr(item.price * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  <form
                    id="nepal-checkout-form"
                    className="checkout-mini-form"
                    onSubmit={handleCheckoutSubmit}
                    noValidate
                    style={{
                      display: "grid",
                      gap: "14px",
                      paddingTop: "4px",
                    }}
                  >
                    <div style={{ display: "grid", gap: "8px" }}>
                      <span style={labelStyle}>Delivery</span>

                      <div
                        role="group"
                        aria-label="Delivery region"
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "8px",
                        }}
                      >
                        <button
                          type="button"
                          aria-pressed={zone === "valley"}
                          onClick={() => handleZoneChange("valley")}
                          style={{
                            minHeight: "40px",
                            padding: "8px 10px",
                            fontSize: "0.78rem",
                            fontWeight: 600,
                            borderRadius: "6px",
                            cursor: "pointer",
                            border: `1px solid ${
                              zone === "valley" ? GOLD_ACCENT : BORDER_SUBTLE
                            }`,
                            background:
                              zone === "valley"
                                ? GOLD_ACCENT
                                : SURFACE_ELEVATED,
                            color:
                              zone === "valley"
                                ? GOLD_DARK_TEXT
                                : TEXT_PRIMARY,
                          }}
                        >
                          Kathmandu Valley
                        </button>
                        <button
                          type="button"
                          aria-pressed={zone === "outside"}
                          onClick={() => handleZoneChange("outside")}
                          style={{
                            minHeight: "40px",
                            padding: "8px 10px",
                            fontSize: "0.78rem",
                            fontWeight: 600,
                            borderRadius: "6px",
                            cursor: "pointer",
                            border: `1px solid ${
                              zone === "outside" ? GOLD_ACCENT : BORDER_SUBTLE
                            }`,
                            background:
                              zone === "outside"
                                ? GOLD_ACCENT
                                : SURFACE_ELEVATED,
                            color:
                              zone === "outside"
                                ? GOLD_DARK_TEXT
                                : TEXT_PRIMARY,
                          }}
                        >
                          Outside Valley
                        </button>
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(140px, 1fr))",
                          gap: "8px",
                        }}
                      >
                        <select
                          aria-label="District"
                          value={district}
                          onChange={(e) => setDistrict(e.target.value)}
                          style={fieldStyle}
                        >
                          {(zone === "valley"
                            ? VALLEY_DISTRICTS
                            : OUTSIDE_VALLEY_DISTRICTS
                          ).map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>

                        <input
                          type="text"
                          aria-label="Street, Tole, or Chowk"
                          placeholder="Street / Tole / Chowk"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          style={fieldStyle}
                        />
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(140px, 1fr))",
                          gap: "8px",
                        }}
                      >
                        <input
                          type="text"
                          aria-label="Full Name"
                          placeholder="Full Name"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          style={fieldStyle}
                        />
                        <input
                          type="tel"
                          aria-label="Mobile Number"
                          placeholder="Mobile (+977 / 98XXXXXXXX)"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          style={fieldStyle}
                        />
                      </div>
                    </div>

                    <div style={{ display: "grid", gap: "8px" }}>
                      <span style={labelStyle}>Payment</span>

                      <div
                        role="group"
                        aria-label="Payment method"
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "8px",
                        }}
                      >
                        {PAYMENT_OPTIONS.map((option) => {
                          const Icon = option.icon;
                          const selected = paymentMethod === option.id;
                          return (
                            <button
                              key={option.id}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => setPaymentMethod(option.id)}
                              style={{
                                minHeight: "40px",
                                display: "flex",
                                alignItems: "center",
                                gap: "7px",
                                padding: "9px 11px",
                                fontSize: "0.78rem",
                                fontWeight: selected ? 600 : 500,
                                borderRadius: "6px",
                                cursor: "pointer",
                                border: `1px solid ${
                                  selected ? GOLD_ACCENT : BORDER_SUBTLE
                                }`,
                                background: selected
                                  ? GOLD_ACCENT
                                  : SURFACE_ELEVATED,
                                color: selected
                                  ? GOLD_DARK_TEXT
                                  : TEXT_PRIMARY,
                              }}
                            >
                              <Icon size={14} aria-hidden="true" />
                              <span>{option.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {paymentMethod !== "cod" && (
                        <input
                          type="text"
                          aria-label="Payment reference or ID"
                          placeholder={
                            paymentMethod === "fonepay_sandbox"
                              ? "Fonepay / bank transfer remark (optional)"
                              : `${
                                  paymentMethod === "esewa_sandbox"
                                    ? "eSewa"
                                    : "Khalti"
                                } ID or reference (optional)`
                          }
                          value={paymentRef}
                          onChange={(e) => setPaymentRef(e.target.value)}
                          style={fieldStyle}
                        />
                      )}

                      <p
                        style={{
                          margin: 0,
                          fontSize: "0.74rem",
                          color: TEXT_MUTED,
                          lineHeight: 1.4,
                        }}
                      >
                        {paymentMethod === "cod"
                          ? zone === "valley"
                            ? "Pay upon delivery in Kathmandu Valley (1–2 days)."
                            : "Pay upon delivery via nationwide courier (2–4 days)."
                          : "Order recorded with sandbox reference; live gateway verification activates once merchant keys are connected."}
                      </p>
                    </div>

                    {checkoutError && (
                      <p
                        role="alert"
                        className="checkout-error-msg"
                        style={{
                          margin: 0,
                          fontSize: "0.78rem",
                          color: "#fca5a5",
                        }}
                      >
                        {checkoutError}
                      </p>
                    )}
                  </form>
                </div>

                {/* Pinned Footer */}
                <div
                  className="drawer-footer"
                  style={{
                    padding: "16px 20px",
                    borderTop: `1px solid ${BORDER_SUBTLE}`,
                    backgroundColor: SURFACE_BG,
                    display: "grid",
                    gap: "8px",
                    flexShrink: 0,
                  }}
                >
                  <div
                    className="summary-line"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.84rem",
                      color: TEXT_MUTED,
                    }}
                  >
                    <span>Subtotal</span>
                    <span>{formatNpr(subtotal)}</span>
                  </div>
                  <div
                    className="summary-line"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.84rem",
                      color: TEXT_MUTED,
                    }}
                  >
                    <span>Delivery ({district})</span>
                    <span>
                      {deliveryFee === 0
                        ? "Complimentary"
                        : formatNpr(deliveryFee)}
                    </span>
                  </div>
                  <div
                    className="summary-line total-line"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.98rem",
                      fontWeight: 600,
                      color: TEXT_PRIMARY,
                      paddingTop: "6px",
                      borderTop: "1px solid rgba(215, 174, 104, 0.14)",
                      marginBottom: "4px",
                    }}
                  >
                    <span>Total</span>
                    <span style={{ color: GOLD_ACCENT }}>
                      {formatNpr(grandTotal)}
                    </span>
                  </div>
                  <button
                    type="submit"
                    form="nepal-checkout-form"
                    disabled={placingOrder}
                    style={{
                      width: "100%",
                      minHeight: "42px",
                      padding: "12px 16px",
                      borderRadius: "6px",
                      border: "none",
                      background: GOLD_ACCENT,
                      color: GOLD_DARK_TEXT,
                      fontWeight: 600,
                      fontSize: "0.84rem",
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      cursor: placingOrder ? "not-allowed" : "pointer",
                      opacity: placingOrder ? 0.7 : 1,
                    }}
                  >
                    <span>
                      {placingOrder
                        ? "Confirming Order..."
                        : user
                          ? "Place Atelier Order"
                          : "Login to Place Order"}
                    </span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
import React, { useState, useEffect, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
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

const VALLEY_DISTRICTS = ["Kathmandu", "Lalitpur", "Bhaktapur"];
const OUTSIDE_VALLEY_DISTRICTS = [
  "Pokhara (Kaski)",
  "Chitwan (Bharatpur)",
  "Butwal (Rupandehi)",
  "Biratnagar (Morang)",
  "Dharan (Sunsari)",
  "Other District",
];

const PAYMENT_OPTIONS = [
  { id: "cod", label: "Cash on Delivery", icon: Banknote },
  { id: "fonepay", label: "Fonepay QR", icon: QrCode },
  { id: "esewa", label: "eSewa", icon: Wallet },
  { id: "khalti", label: "Khalti", icon: Wallet },
];

const SURFACE_BG = "#14110f";
const SURFACE_ELEVATED = "#1d1815";
const TEXT_PRIMARY = "#f5efe6";
const TEXT_MUTED = "rgba(245, 239, 230, 0.72)";
const GOLD_ACCENT = "#d7ae68";
const GOLD_DARK_TEXT = "#14110f";
const BORDER_SUBTLE = "rgba(215, 174, 104, 0.24)";

const fieldStyle = {
  width: "100%",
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
  fontSize: "0.7rem",
  fontWeight: 600,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: GOLD_ACCENT,
};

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

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (user?.name && !customerName) {
      setCustomerName(user.name);
    }
    if (user?.phone && !phone) {
      setPhone(user.phone);
    }
  }, [user, customerName, phone]);

  useEffect(() => {
    if (zone === "valley") {
      if (!VALLEY_DISTRICTS.includes(district)) {
        setDistrict("Kathmandu");
      }
    } else if (!OUTSIDE_VALLEY_DISTRICTS.includes(district)) {
      setDistrict("Pokhara (Kaski)");
    }
  }, [zone, district]);

  const deliveryFee = useMemo(() => {
    if (items.length === 0) return 0;
    if (zone === "valley") {
      return subtotal >= 15000 ? 0 : 150;
    }
    return subtotal >= 25000 ? 0 : 350;
  }, [items.length, zone, subtotal]);

  const grandTotal = subtotal + deliveryFee;
  const totalCount = items.reduce((acc, i) => acc + i.quantity, 0);

  const handleCheckoutSubmit = (e) => {
    e.preventDefault();
    if (items.length === 0 || placingOrder) return;

    const trimmedName = customerName.trim();
    const trimmedPhone = phone.trim();
    const trimmedAddress = address.trim();

    if (!trimmedName || !trimmedPhone || !trimmedAddress) {
      setCheckoutError("Please complete your name, phone number, and address.");
      return;
    }

    setCheckoutError("");

    const draftOrder = {
      customerName: trimmedName,
      phone: trimmedPhone,
      zone,
      district,
      address: trimmedAddress,
      paymentMethod,
      paymentRef: paymentRef.trim(),
      deliveryFee,
      grandTotal,
    };

    if (!user) {
      onRequireAuth?.(draftOrder);
      return;
    }

    setPlacingOrder(true);

    setTimeout(() => {
      const orderNum = `SH-${Math.floor(100000 + Math.random() * 900000)}`;
      setPlacingOrder(false);
      setAddress("");
      setPaymentRef("");
      onClearCart?.();
      onClose?.();
      onOrderConfirmed?.(orderNum);
    }, 550);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1200,
            backgroundColor: "rgba(0, 0, 0, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <motion.aside
            className="drawer-panel cart-drawer-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping Bag"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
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
                    fontSize: "0.68rem",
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
                type="button"
                className="icon-close-btn"
                onClick={onClose}
                aria-label="Close shopping bag"
                style={{
                  width: "34px",
                  height: "34px",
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
                <X size={18} />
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
                  <ShoppingBag size={22} />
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
                  {items.map((item) => {
                    const key = `${item.id}-${item.size || "default"}`;
                    return (
                      <div
                        key={key}
                        className="cart-item-row"
                        style={{
                          display: "flex",
                          gap: "12px",
                          paddingBottom: "14px",
                          borderBottom: `1px solid rgba(215, 174, 104, 0.14)`,
                        }}
                      >
                        <img
                          src={item.image}
                          alt={item.name}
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
                              onClick={() => onRemoveItem?.(item.id, item.size)}
                              aria-label={`Remove ${item.name}`}
                              style={{
                                background: "transparent",
                                border: "none",
                                color: TEXT_MUTED,
                                cursor: "pointer",
                                padding: "2px",
                                flexShrink: 0,
                              }}
                            >
                              <Trash2 size={14} />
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
                            </strong>{" "}
                            • {item.category}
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
                                gap: "10px",
                                padding: "4px 8px",
                                borderRadius: "6px",
                                border: `1px solid ${BORDER_SUBTLE}`,
                                background: SURFACE_ELEVATED,
                                fontSize: "0.8rem",
                              }}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuantity?.(
                                    item.id,
                                    item.size,
                                    item.quantity - 1
                                  )
                                }
                                aria-label="Decrease quantity"
                                style={{
                                  background: "transparent",
                                  border: "none",
                                  color: TEXT_PRIMARY,
                                  cursor: "pointer",
                                  display: "grid",
                                  placeItems: "center",
                                  padding: 0,
                                }}
                              >
                                <Minus size={13} />
                              </button>
                              <span>{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuantity?.(
                                    item.id,
                                    item.size,
                                    item.quantity + 1
                                  )
                                }
                                aria-label="Increase quantity"
                                style={{
                                  background: "transparent",
                                  border: "none",
                                  color: TEXT_PRIMARY,
                                  cursor: "pointer",
                                  display: "grid",
                                  placeItems: "center",
                                  padding: 0,
                                }}
                              >
                                <Plus size={13} />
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
                    style={{
                      display: "grid",
                      gap: "14px",
                      paddingTop: "4px",
                    }}
                  >
                    <div style={{ display: "grid", gap: "8px" }}>
                      <span style={labelStyle}>Delivery</span>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "8px",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setZone("valley")}
                          style={{
                            padding: "8px 10px",
                            fontSize: "0.78rem",
                            fontWeight: 600,
                            borderRadius: "6px",
                            cursor: "pointer",
                            border: `1px solid ${
                              zone === "valley" ? GOLD_ACCENT : BORDER_SUBTLE
                            }`,
                            background:
                              zone === "valley" ? GOLD_ACCENT : SURFACE_ELEVATED,
                            color:
                              zone === "valley" ? GOLD_DARK_TEXT : TEXT_PRIMARY,
                          }}
                        >
                          Kathmandu Valley
                        </button>
                        <button
                          type="button"
                          onClick={() => setZone("outside")}
                          style={{
                            padding: "8px 10px",
                            fontSize: "0.78rem",
                            fontWeight: 600,
                            borderRadius: "6px",
                            cursor: "pointer",
                            border: `1px solid ${
                              zone === "outside" ? GOLD_ACCENT : BORDER_SUBTLE
                            }`,
                            background:
                              zone === "outside" ? GOLD_ACCENT : SURFACE_ELEVATED,
                            color:
                              zone === "outside" ? GOLD_DARK_TEXT : TEXT_PRIMARY,
                          }}
                        >
                          Outside Valley
                        </button>
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1.25fr",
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
                          placeholder="Street / Tole / Chowk"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          style={fieldStyle}
                        />
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "8px",
                        }}
                      >
                        <input
                          type="text"
                          placeholder="Full Name"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          style={fieldStyle}
                        />
                        <input
                          type="tel"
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
                              onClick={() => setPaymentMethod(option.id)}
                              style={{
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
                              <Icon size={14} />
                              <span>{option.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {paymentMethod !== "cod" && (
                        <input
                          type="text"
                          placeholder={
                            paymentMethod === "fonepay"
                              ? "Fonepay / bank transfer remark (optional)"
                              : `${
                                  paymentMethod === "esewa" ? "eSewa" : "Khalti"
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
                          fontSize: "0.72rem",
                          color: TEXT_MUTED,
                          lineHeight: 1.4,
                        }}
                      >
                        {paymentMethod === "cod"
                          ? zone === "valley"
                            ? "Pay upon delivery in Kathmandu Valley (1–2 days)."
                            : "Pay upon delivery via nationwide courier (2–4 days)."
                          : "Order recorded with reference; live payment gateway verification activates once backend merchant keys are connected."}
                      </p>
                    </div>

                    {checkoutError && (
                      <p
                        className="checkout-error-msg"
                        style={{
                          margin: 0,
                          fontSize: "0.78rem",
                          color: "#f87171",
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
                      borderTop: `1px solid rgba(215, 174, 104, 0.14)`,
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
                    <ArrowRight size={16} />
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
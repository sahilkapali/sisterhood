
import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
} from "react";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";

import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  Wallet,
  Banknote,
} from "lucide-react";

import { formatNpr } from "../utils/formatPrice.js";
import { apiRequest } from "../utils/api.js";

const VALLEY_DISTRICTS = [
  "Kathmandu",
  "Lalitpur",
  "Bhaktapur",
];

const OUTSIDE_VALLEY_DISTRICTS = [
  "Pokhara (Kaski)",
  "Chitwan (Bharatpur)",
  "Butwal (Rupandehi)",
  "Biratnagar (Morang)",
  "Dharan (Sunsari)",
  "Other District",
];

// Only payment methods supported by the backend.
const PAYMENT_OPTIONS = [
  {
    id: "cod",
    label: "Cash on Delivery",
    icon: Banknote,
  },
  {
    id: "esewa_sandbox",
    label: "eSewa",
    icon: Wallet,
  },
  {
    id: "khalti_sandbox",
    label: "Khalti",
    icon: Wallet,
  },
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
  minHeight: "42px",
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

  return (
    /^(\+977)?9[6-8]\d{8}$/.test(cleaned) ||
    /^0?1\d{6,7}$/.test(cleaned)
  );
}

function getItemKey(item) {
  return (
    item.variantKey ||
    `${item._id || item.id || item.slug}__${
      item.size || "M"
    }__${item.shade || item.color || "Noir"}`
  );
}

function getProductIdentifier(item) {
  return (
    item.productId ||
    item._id ||
    item.slug ||
    item.id ||
    ""
  );
}

function normalizePaymentMethod(method) {
  const supportedMethods = [
    "cod",
    "esewa_sandbox",
    "khalti_sandbox",
  ];

  return supportedMethods.includes(method)
    ? method
    : "cod";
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

  const [zone, setZone] = useState("valley");
  const [district, setDistrict] = useState("Kathmandu");

  const [address, setAddress] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("cod");

  const [checkoutError, setCheckoutError] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);

  const drawerRef = useRef(null);
  const closeBtnRef = useRef(null);

  const prefersReducedMotion = useReducedMotion();

  // Fill customer information from the authenticated account.
  useEffect(() => {
    if (user?.name) {
      setCustomerName(user.name);
    }

    const userPhone =
      user?.phone ||
      user?.shippingAddress?.phone ||
      "";

    if (userPhone) {
      setPhone(userPhone);
    }
  }, [user]);

  // Prevent background scrolling and handle keyboard navigation.
  useEffect(() => {
    if (!isOpen) return;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 60);

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose?.();
        return;
      }

      if (event.key !== "Tab" || !drawerRef.current) {
        return;
      }

      const focusableElements = Array.from(
        drawerRef.current.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'
        )
      );

      if (!focusableElements.length) return;

      const first = focusableElements[0];
      const last = focusableElements[
        focusableElements.length - 1
      ];

      if (
        event.shiftKey &&
        document.activeElement === first
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      clearTimeout(focusTimer);

      document.body.style.overflow = previousOverflow;

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );

      previousFocus?.focus?.();
    };
  }, [isOpen, onClose]);

  // Calculate shipping charges.
  const deliveryFee = useMemo(() => {
    if (items.length === 0) return 0;

    if (zone === "valley") {
      return subtotal >= 15000 ? 0 : 150;
    }

    return subtotal >= 25000 ? 0 : 350;
  }, [items.length, zone, subtotal]);

  const freeShippingThreshold =
    zone === "valley" ? 15000 : 25000;

  const remainingForFreeShipping = Math.max(
    0,
    freeShippingThreshold - subtotal
  );

  const grandTotal = subtotal + deliveryFee;

  const totalCount = items.reduce(
    (total, item) =>
      total + Math.max(0, Number(item.quantity) || 0),
    0
  );

  const handleZoneChange = (nextZone) => {
    setZone(nextZone);

    if (nextZone === "valley") {
      if (!VALLEY_DISTRICTS.includes(district)) {
        setDistrict("Kathmandu");
      }
    } else if (
      !OUTSIDE_VALLEY_DISTRICTS.includes(district)
    ) {
      setDistrict("Pokhara (Kaski)");
    }

    setCheckoutError("");
  };

  // Create the order payload expected by orderRoutes.js.
  const buildOrderPayload = () => ({
    items: items.map((item) => ({
      productId: getProductIdentifier(item),
      slug: item.slug || undefined,
      colorName:
        item.shade ||
        item.color ||
        item.colorName ||
        "",
      size: item.size || "M",
      quantity: Math.max(
        1,
        Math.floor(Number(item.quantity) || 1)
      ),
    })),

    deliveryZone:
      zone === "outside"
        ? "outside_valley"
        : "kathmandu_valley",

    paymentMethod: normalizePaymentMethod(paymentMethod),

    shippingAddress: {
      fullName: customerName.trim(),
      phone: phone.trim(),
      city: district,
      addressLine: address.trim(),
    },
  });

  // Single checkout implementation: the backend calculates
  // the authoritative product prices, shipping fee and total.
  const handleCheckoutSubmit = async (event) => {
    event.preventDefault();

    if (placingOrder || items.length === 0) {
      return;
    }

    const trimmedName = customerName.trim();
    const trimmedPhone = phone.trim();
    const trimmedAddress = address.trim();

    if (
      !trimmedName ||
      !trimmedPhone ||
      !trimmedAddress
    ) {
      setCheckoutError(
        "Please complete your name, phone number, and address."
      );
      return;
    }

    if (!isValidNepalPhone(trimmedPhone)) {
      setCheckoutError(
        "Enter a valid Nepal mobile number (e.g. 98XXXXXXXX or +97798XXXXXXXX)."
      );
      return;
    }

    if (!district.trim()) {
      setCheckoutError("Please select your delivery district.");
      return;
    }

    const draftOrder = {
      customerName: trimmedName,
      phone: trimmedPhone,
      zone,
      deliveryZone:
        zone === "outside"
          ? "outside_valley"
          : "kathmandu_valley",
      district,
      address: trimmedAddress,
      paymentMethod: normalizePaymentMethod(paymentMethod),
    };

    setCheckoutError("");

    // Authentication is required by the backend protect middleware.
    if (!user) {
      onRequireAuth?.(draftOrder);
      return;
    }

    const invalidItem = items.find(
      (item) => !getProductIdentifier(item)
    );

    if (invalidItem) {
      setCheckoutError(
        "A product in your bag has no valid product ID. Please remove it and add it again."
      );
      return;
    }

    setPlacingOrder(true);

    try {
      const payload = buildOrderPayload();

      const response = await apiRequest("/orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (!response?.order?._id) {
        throw new Error(
          "The server did not return a valid order confirmation."
        );
      }

      const createdOrder = response.order;

      // Clear the cart only after successful backend confirmation.
      onClearCart?.();

      setAddress("");
      setCheckoutError("");

      onClose?.();

      onOrderConfirmed?.(
        createdOrder.orderNumber,
        createdOrder
      );
    } catch (error) {
      if (error?.status === 401) {
        setCheckoutError(
          "Your session has expired. Please log in again."
        );

        onRequireAuth?.(draftOrder);
      } else {
        setCheckoutError(
          error?.message ||
          "Unable to place your order. Please try again."
        );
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
          transition={{
            duration: prefersReducedMotion ? 0.12 : 0.2,
          }}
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
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { x: "100%" }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { x: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { x: "100%" }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.12 }
                : {
                    type: "spring",
                    damping: 30,
                    stiffness: 300,
                  }
            }
            onClick={(event) => event.stopPropagation()}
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
              boxShadow: "-12px 0 36px rgba(0,0,0,0.45)",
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
                flexShrink: 0,
              }}
            >
              <div>
                <span
                  style={{
                    display: "block",
                    fontSize: "0.7rem",
                    letterSpacing: "0.14em",
                    color: GOLD_ACCENT,
                  }}
                >
                  SISTERHOOD ATELIER
                </span>

                <h2
                  style={{
                    margin: "4px 0 0",
                    fontSize: "1.15rem",
                    fontWeight: 500,
                  }}
                >
                  Shopping Bag ({totalCount})
                </h2>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close shopping bag"
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "50%",
                  border: `1px solid ${BORDER_SUBTLE}`,
                  background: SURFACE_ELEVATED,
                  color: TEXT_PRIMARY,
                  cursor: "pointer",
                  display: "grid",
                  placeItems: "center",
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
                <ShoppingBag
                  size={32}
                  color={GOLD_ACCENT}
                />

                <h3>Your bag is currently empty</h3>

                <p
                  style={{
                    color: TEXT_MUTED,
                    fontSize: "0.84rem",
                  }}
                >
                  Explore our collections and discover
                  your next favourite piece.
                </p>

                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    padding: "12px 20px",
                    border: "none",
                    borderRadius: "6px",
                    background: GOLD_ACCENT,
                    color: GOLD_DARK_TEXT,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  EXPLORE COLLECTIONS
                </button>
              </div>
            ) : (
              <>
                {/* Free shipping indicator */}
                <div
                  style={{
                    padding: "10px 20px",
                    background: SURFACE_ELEVATED,
                    borderBottom: `1px solid ${BORDER_SUBTLE}`,
                    fontSize: "0.76rem",
                    color:
                      remainingForFreeShipping === 0
                        ? GOLD_ACCENT
                        : TEXT_MUTED,
                  }}
                >
                  {remainingForFreeShipping === 0
                    ? "Complimentary delivery unlocked!"
                    : `Add ${formatNpr(
                        remainingForFreeShipping
                      )} more for complimentary delivery.`}
                </div>

                {/* Cart and checkout form */}
                <div
                  className="drawer-body cart-items-scroll"
                  style={{
                    flex: 1,
                    overflowY: "auto",
                    padding: "16px 20px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                  }}
                >
                  {items.map((item) => {
                    const itemKey = getItemKey(item);

                    const itemName =
                      item.name || item.title || "Product";

                    const displayShade =
                      item.shade ||
                      item.color ||
                      item.colorName;

                    return (
                      <div
                        key={itemKey}
                        className="cart-item-row"
                        style={{
                          display: "flex",
                          gap: "12px",
                          paddingBottom: "14px",
                          borderBottom:
                            "1px solid rgba(215,174,104,0.14)",
                        }}
                      >
                        <img
                          src={item.image || ""}
                          alt={itemName}
                          width={68}
                          height={84}
                          loading="lazy"
                          style={{
                            width: "68px",
                            height: "84px",
                            objectFit: "cover",
                            borderRadius: "6px",
                            background: SURFACE_ELEVATED,
                          }}
                        />

                        <div
                          style={{
                            flex: 1,
                            minWidth: 0,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              gap: "8px",
                            }}
                          >
                            <h4
                              style={{
                                margin: 0,
                                fontSize: "0.9rem",
                                fontWeight: 500,
                              }}
                            >
                              {itemName}
                            </h4>

                            <button
                              type="button"
                              onClick={() =>
                                onRemoveItem?.(itemKey)
                              }
                              aria-label={`Remove ${itemName}`}
                              style={{
                                background: "transparent",
                                border: "none",
                                color: TEXT_MUTED,
                                cursor: "pointer",
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>

                          <p
                            style={{
                              margin: "5px 0 10px",
                              fontSize: "0.76rem",
                              color: TEXT_MUTED,
                            }}
                          >
                            Size: {item.size || "M"}
                            {displayShade
                              ? ` • ${displayShade}`
                              : ""}
                            {item.category
                              ? ` • ${item.category}`
                              : ""}
                          </p>

                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "10px",
                                padding: "3px 7px",
                                border: `1px solid ${BORDER_SUBTLE}`,
                                borderRadius: "6px",
                              }}
                            >
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() =>
                                  onUpdateQuantity?.(
                                    itemKey,
                                    -1
                                  )
                                }
                                style={{
                                  background: "transparent",
                                  border: "none",
                                  color: TEXT_PRIMARY,
                                  cursor: "pointer",
                                }}
                              >
                                <Minus size={13} />
                              </button>

                              <span>
                                {item.quantity}
                              </span>

                              <button
                                type="button"
                                aria-label="Increase quantity"
                                onClick={() =>
                                  onUpdateQuantity?.(
                                    itemKey,
                                    1
                                  )
                                }
                                style={{
                                  background: "transparent",
                                  border: "none",
                                  color: TEXT_PRIMARY,
                                  cursor: "pointer",
                                }}
                              >
                                <Plus size={13} />
                              </button>
                            </div>

                            <strong>
                              {formatNpr(
                                Number(item.price || 0) *
                                  Number(item.quantity || 0)
                              )}
                            </strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Checkout form */}
                  <form
                    id="nepal-checkout-form"
                    onSubmit={handleCheckoutSubmit}
                    style={{
                      display: "grid",
                      gap: "14px",
                    }}
                  >
                    <h3
                      style={{
                        margin: "4px 0",
                        fontSize: "0.95rem",
                        fontWeight: 500,
                      }}
                    >
                      Delivery Details
                    </h3>

                    {/* Delivery zone */}
                    <div style={{ display: "grid", gap: "7px" }}>
                      <label style={labelStyle}>
                        Delivery Area
                      </label>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "8px",
                        }}
                      >
                        {[
                          {
                            value: "valley",
                            label: "Kathmandu Valley",
                          },
                          {
                            value: "outside",
                            label: "Outside Valley",
                          },
                        ].map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={zone === option.value}
                            onClick={() =>
                              handleZoneChange(option.value)
                            }
                            style={{
                              padding: "10px 6px",
                              borderRadius: "6px",
                              border: `1px solid ${
                                zone === option.value
                                  ? GOLD_ACCENT
                                  : BORDER_SUBTLE
                              }`,
                              background:
                                zone === option.value
                                  ? GOLD_ACCENT
                                  : SURFACE_ELEVATED,
                              color:
                                zone === option.value
                                  ? GOLD_DARK_TEXT
                                  : TEXT_PRIMARY,
                              fontSize: "0.75rem",
                              cursor: "pointer",
                            }}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Customer details */}
                    <div style={{ display: "grid", gap: "8px" }}>
                      <label style={labelStyle}>
                        Shipping Information
                      </label>

                      <input
                        type="text"
                        placeholder="Full Name"
                        aria-label="Full Name"
                        autoComplete="name"
                        value={customerName}
                        onChange={(event) =>
                          setCustomerName(event.target.value)
                        }
                        style={fieldStyle}
                        required
                      />

                      <input
                        type="tel"
                        placeholder="Mobile (+977 / 98XXXXXXXX)"
                        aria-label="Mobile Number"
                        autoComplete="tel"
                        value={phone}
                        onChange={(event) =>
                          setPhone(event.target.value)
                        }
                        style={fieldStyle}
                        required
                      />

                      <select
                        value={district}
                        onChange={(event) =>
                          setDistrict(event.target.value)
                        }
                        aria-label="Delivery District"
                        style={fieldStyle}
                        required
                      >
                        {(zone === "valley"
                          ? VALLEY_DISTRICTS
                          : OUTSIDE_VALLEY_DISTRICTS
                        ).map((value) => (
                          <option
                            key={value}
                            value={value}
                            style={{
                              background: SURFACE_BG,
                              color: TEXT_PRIMARY,
                            }}
                          >
                            {value}
                          </option>
                        ))}
                      </select>

                      <textarea
                        placeholder="Street / Tole / Chowk / House details"
                        aria-label="Delivery Address"
                        autoComplete="street-address"
                        rows={3}
                        value={address}
                        onChange={(event) =>
                          setAddress(event.target.value)
                        }
                        style={{
                          ...fieldStyle,
                          resize: "vertical",
                        }}
                        required
                      />
                    </div>

                    {/* Payment */}
                    <div style={{ display: "grid", gap: "8px" }}>
                      <label style={labelStyle}>
                        Payment Method
                      </label>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "8px",
                        }}
                      >
                        {PAYMENT_OPTIONS.map((option) => {
                          const Icon = option.icon;

                          const selected =
                            paymentMethod === option.id;

                          return (
                            <button
                              key={option.id}
                              type="button"
                              aria-pressed={selected}
                              onClick={() =>
                                setPaymentMethod(option.id)
                              }
                              style={{
                                minHeight: "42px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "7px",
                                padding: "9px",
                                borderRadius: "6px",
                                border: `1px solid ${
                                  selected
                                    ? GOLD_ACCENT
                                    : BORDER_SUBTLE
                                }`,
                                background: selected
                                  ? GOLD_ACCENT
                                  : SURFACE_ELEVATED,
                                color: selected
                                  ? GOLD_DARK_TEXT
                                  : TEXT_PRIMARY,
                                fontSize: "0.76rem",
                                cursor: "pointer",
                              }}
                            >
                              <Icon size={15} />
                              {option.label}
                            </button>
                          );
                        })}
                      </div>

                      <p
                        style={{
                          margin: 0,
                          fontSize: "0.74rem",
                          color: TEXT_MUTED,
                          lineHeight: 1.5,
                        }}
                      >
                        {paymentMethod === "cod"
                          ? "Pay when your order is delivered."
                          : "Sandbox payment selection only. Payment gateway verification must be configured before accepting live online payments."}
                      </p>
                    </div>

                    {checkoutError && (
                      <p
                        role="alert"
                        style={{
                          margin: 0,
                          color: "#fca5a5",
                          fontSize: "0.8rem",
                          lineHeight: 1.5,
                        }}
                      >
                        {checkoutError}
                      </p>
                    )}
                  </form>
                </div>

                {/* Order summary */}
                <div
                  className="drawer-footer"
                  style={{
                    padding: "16px 20px",
                    borderTop: `1px solid ${BORDER_SUBTLE}`,
                    background: SURFACE_BG,
                    display: "grid",
                    gap: "10px",
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      color: TEXT_MUTED,
                      fontSize: "0.84rem",
                    }}
                  >
                    <span>Subtotal</span>
                    <span>{formatNpr(subtotal)}</span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      color: TEXT_MUTED,
                      fontSize: "0.84rem",
                    }}
                  >
                    <span>Delivery</span>

                    <span>
                      {deliveryFee === 0
                        ? "Complimentary"
                        : formatNpr(deliveryFee)}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      borderTop:
                        "1px solid rgba(215,174,104,0.14)",
                      paddingTop: "10px",
                      fontSize: "0.98rem",
                      fontWeight: 600,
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
                    disabled={placingOrder || items.length === 0}
                    style={{
                      width: "100%",
                      minHeight: "44px",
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
                      cursor: placingOrder
                        ? "not-allowed"
                        : "pointer",
                      opacity: placingOrder ? 0.7 : 1,
                    }}
                  >
                    <span>
                      {placingOrder
                        ? "Placing Order..."
                        : user
                          ? "Place Atelier Order"
                          : "Login to Place Order"}
                    </span>

                    {!placingOrder && (
                      <ArrowRight size={16} />
                    )}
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

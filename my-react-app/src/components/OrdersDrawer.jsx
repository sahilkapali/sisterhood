import React, { useEffect, useState } from "react";
import { X, Package } from "lucide-react";
import { apiRequest } from "../utils/api.js";
import { formatNpr } from "../utils/formatPrice.js";

function formatPaymentMethod(method) {
  if (method === "cod") return "Cash on Delivery";
  if (method === "esewa_sandbox") return "eSewa (Legacy Sandbox)";
  if (method === "khalti_sandbox") return "Khalti (Legacy Sandbox)";
  return "Cash on Delivery";
}

function formatOrderDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB");
}

export default function OrdersDrawer({ open, isOpen, onClose, user }) {
  const drawerOpen = Boolean(open ?? isOpen);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setError("");
      setLoading(false);
      return;
    }

    if (!drawerOpen) return;

    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError("");

    apiRequest("/orders/my-orders", { signal: controller.signal })
      .then((data) => {
        if (!active) return;
        setOrders(Array.isArray(data?.orders) ? data.orders : []);
      })
      .catch((err) => {
        if (!active || err?.name === "AbortError") return;
        setError(err?.message || "Could not load orders.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [drawerOpen, user]);

  useEffect(() => {
    if (!drawerOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose?.();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen, onClose]);

  if (!drawerOpen) return null;

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="side-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Order History"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-header">
          <div>
            <span className="eyebrow-gold">Account Archive</span>
            <h2 className="drawer-title">My Orders</h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            aria-label="Close orders drawer"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="drawer-body">
          {!user ? (
            <div className="drawer-empty-state">
              <Package size={28} aria-hidden="true" />
              <h3>Sign in to view orders</h3>
              <p>Orders are tied to your authenticated Sisterhood account.</p>
            </div>
          ) : loading ? (
            <p className="ml-body-text" role="status">
              Loading orders...
            </p>
          ) : error ? (
            <p className="form-error-msg" role="alert">
              {error}
            </p>
          ) : orders.length === 0 ? (
            <div className="drawer-empty-state">
              <Package size={28} aria-hidden="true" />
              <h3>No orders yet</h3>
              <p>Your completed atelier orders will appear here.</p>
            </div>
          ) : (
            <div className="cart-items-list">
              {orders.map((order) => (
                <div
                  key={order._id || order.orderNumber}
                  className="cart-item-row"
                >
                  <div className="cart-item-details">
                    <div className="cart-item-top">
                      <h4>{order.orderNumber}</h4>
                      <span className="order-ref-badge">{order.status}</span>
                    </div>
                    <p className="cart-item-variant">
                      {formatOrderDate(order.createdAt)} •{" "}
                      {formatPaymentMethod(order.paymentMethod)}
                    </p>
                    <p className="cart-item-variant">
                      {Array.isArray(order.items) && order.items.length > 0
                        ? order.items
                            .map(
                              (i) =>
                                `${i.title || i.name || "Item"} (${i.size || "M"} ×${i.quantity || 1})`
                            )
                            .join(", ")
                        : "—"}
                    </p>
                    <div className="cart-item-bottom">
                      <span className="cart-item-variant">
                        {order.shippingAddress?.district ||
                          order.shippingAddress?.city ||
                          ""}
                      </span>
                      <span className="cart-item-subtotal">
                        {formatNpr(order.totalNpr)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
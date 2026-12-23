import React, { useMemo, useState } from "react";

const ORDER_STATUSES = ["all", "placed", "confirmed", "dispatched", "delivered", "cancelled"];
const LOW_STOCK_THRESHOLD = 5;

function getPrimaryVariant(product) {
  return Array.isArray(product?.variants) && product.variants.length > 0
    ? product.variants[0]
    : { priceNpr: product?.priceNpr ?? 0, stock: product?.stock ?? 0, size: "Standard", color: "Default" };
}

export default function AdminConsole({
  user,
  adminSection,
  setAdminSection,
  adminOrders = [],
  adminProducts = [],
  adminError = "",
  onClearError,
  onRefresh,
  onUpdateOrderStatus,
  onUpdateProduct,
  onCreateProduct,
  onExitAdmin,
  isLoading = false,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [editingDrafts, setEditingDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  const [newProduct, setNewProduct] = useState({
    name: "",
    category: "",
    priceNpr: "",
    stock: "",
    image: "",
  });

  // Derived KPI metrics
  const kpis = useMemo(() => {
    const activeOrders = adminOrders.filter((o) => o.status !== "cancelled");
    const revenueNpr = activeOrders.reduce((sum, o) => sum + Number(o.totalNpr || 0), 0);
    const pendingCount = adminOrders.filter((o) => o.status === "placed").length;
    const lowStockCount = adminProducts.filter((p) => {
      const stock = Number(getPrimaryVariant(p).stock ?? 0);
      return stock > 0 && stock <= LOW_STOCK_THRESHOLD;
    }).length;
    const outOfStockCount = adminProducts.filter(
      (p) => Number(getPrimaryVariant(p).stock ?? 0) <= 0
    ).length;

    return {
      totalOrders: adminOrders.length,
      pendingCount,
      revenueNpr,
      lowStockCount,
      outOfStockCount,
    };
  }, [adminOrders, adminProducts]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return adminOrders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(o.orderNumber || "").toLowerCase().includes(q) ||
        String(o.deliveryZone || "").toLowerCase().includes(q) ||
        String(o.paymentMethod || "").toLowerCase().includes(q) ||
        String(o.shippingAddress?.name || "").toLowerCase().includes(q) ||
        String(o.shippingAddress?.phone || "").toLowerCase().includes(q)
      );
    });
  }, [adminOrders, statusFilter, searchQuery]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return adminProducts.filter((p) => {
      const stock = Number(getPrimaryVariant(p).stock ?? 0);
      if (stockFilter === "low" && !(stock > 0 && stock <= LOW_STOCK_THRESHOLD)) return false;
      if (stockFilter === "out" && stock > 0) return false;
      if (!q) return true;
      return (
        String(p.name || "").toLowerCase().includes(q) ||
        String(p.category || "").toLowerCase().includes(q)
      );
    });
  }, [adminProducts, stockFilter, searchQuery]);

  function getDraft(product) {
    const primary = getPrimaryVariant(product);
    return (
      editingDrafts[product._id] || {
        priceNpr: primary.priceNpr ?? product.priceNpr ?? 0,
        stock: primary.stock ?? product.stock ?? 0,
      }
    );
  }

  function updateDraft(productId, field, value) {
    setEditingDrafts((prev) => {
      const current = prev[productId] || {};
      return {
        ...prev,
        [productId]: { ...current, [field]: value },
      };
    });
  }

  async function handleSaveProduct(product) {
    const draft = getDraft(product);
    setSavingId(product._id);
    try {
      await onUpdateProduct(product._id, {
        priceNpr: Number(draft.priceNpr),
        stock: Number(draft.stock),
      });
    } finally {
      setSavingId(null);
    }
  }

  async function handleStatusChange(orderId, nextStatus) {
    setSavingId(orderId);
    try {
      await onUpdateOrderStatus(orderId, nextStatus);
    } finally {
      setSavingId(null);
    }
  }

  async function handleCreateSubmit(e) {
    e.preventDefault();
    if (!newProduct.name.trim() || !newProduct.priceNpr) return;
    setSavingId("create-product");
    try {
      await onCreateProduct({
        name: newProduct.name.trim(),
        category: newProduct.category.trim() || "General",
        priceNpr: Number(newProduct.priceNpr),
        stock: Number(newProduct.stock || 0),
        image: newProduct.image.trim(),
      });
      setNewProduct({ name: "", category: "", priceNpr: "", stock: "", image: "" });
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div>
          <strong>Sisterhood Admin</strong>
          <span>· [Role: {user?.role || "unknown"}]</span>
        </div>
        <div className="admin-topbar-actions">
          <button
            type="button"
            className={adminSection === "orders" ? "is-active" : ""}
            onClick={() => {
              setAdminSection("orders");
              setSearchQuery("");
            }}
          >
            Orders ({adminOrders.length})
          </button>
          <button
            type="button"
            className={adminSection === "products" ? "is-active" : ""}
            onClick={() => {
              setAdminSection("products");
              setSearchQuery("");
            }}
          >
            Products ({adminProducts.length})
          </button>
          <button type="button" onClick={onRefresh} disabled={isLoading}>
            {isLoading ? "Syncing..." : "Refresh"}
          </button>
          <button type="button" onClick={onExitAdmin}>
            Storefront
          </button>
        </div>
      </header>

      <main className="admin-main">
        {adminError && (
          <div role="alert" className="admin-alert-row">
            <span>{adminError}</span>
            {onClearError && (
              <button type="button" onClick={onClearError}>
                Dismiss
              </button>
            )}
          </div>
        )}

        <div className="admin-kpis">
          <div>
            <small>Total Orders</small>
            <strong>{kpis.totalOrders}</strong>
          </div>
          <div>
            <small>Pending Fulfillment</small>
            <strong>{kpis.pendingCount}</strong>
          </div>
          <div>
            <small>Active Revenue</small>
            <strong>NPR {kpis.revenueNpr.toLocaleString("en-NP")}</strong>
          </div>
          <div>
            <small>Low Stock (&le; {LOW_STOCK_THRESHOLD})</small>
            <strong>{kpis.lowStockCount}</strong>
          </div>
          <div>
            <small>Out of Stock</small>
            <strong>{kpis.outOfStockCount}</strong>
          </div>
        </div>

        {adminSection === "orders" ? (
          <section>
            <div className="admin-section-header">
              <h2>Orders Fulfillment</h2>
              <input
                type="search"
                className="admin-search"
                placeholder="Search order #, phone, zone, customer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="admin-filter-bar">
              {ORDER_STATUSES.map((status) => {
                const count =
                  status === "all"
                    ? adminOrders.length
                    : adminOrders.filter((o) => o.status === status).length;
                return (
                  <button
                    key={status}
                    type="button"
                    className={`admin-pill ${statusFilter === status ? "is-active" : ""}`}
                    onClick={() => setStatusFilter(status)}
                  >
                    {status} ({count})
                  </button>
                );
              })}
            </div>

            {filteredOrders.length === 0 ? (
              <p className="admin-empty">No orders match the current filter.</p>
            ) : (
              <ul>
                {filteredOrders.map((o) => {
                  const isExpanded = expandedOrderId === o._id;
                  return (
                    <li key={o._id} className="admin-order-card">
                      <div className="admin-order-row-main">
                        <div className="admin-order-meta">
                          <strong>{o.orderNumber}</strong>
                          <span className={`admin-badge badge-${o.status}`}>
                            {o.status}
                          </span>
                          <span className="admin-muted-text">
                            NPR {Number(o.totalNpr || 0).toLocaleString("en-NP")} ·{" "}
                            {o.paymentMethod} ({o.paymentStatus}) · {o.deliveryZone}
                          </span>
                        </div>

                        <div className="admin-order-actions">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedOrderId(isExpanded ? null : o._id)
                            }
                          >
                            {isExpanded ? "Hide" : "Details"}
                          </button>
                          <select
                            value={o.status}
                            disabled={savingId === o._id}
                            onChange={(e) =>
                              handleStatusChange(o._id, e.target.value)
                            }
                          >
                            <option value="placed">placed</option>
                            <option value="confirmed">confirmed</option>
                            <option value="dispatched">dispatched</option>
                            <option value="delivered">delivered</option>
                            <option value="cancelled">cancelled</option>
                          </select>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="admin-order-details">
                          <div>
                            <strong>Recipient:</strong>{" "}
                            {o.shippingAddress?.name || "—"} (
                            {o.shippingAddress?.phone || "No phone"})
                          </div>
                          <div>
                            <strong>Address:</strong>{" "}
                            {[o.shippingAddress?.address, o.shippingAddress?.city]
                              .filter(Boolean)
                              .join(", ") || "—"}
                          </div>
                          <div>
                            <strong>Items:</strong>{" "}
                            {Array.isArray(o.items) && o.items.length > 0
                              ? o.items
                                  .map(
                                    (item) =>
                                      `${item.name} × ${item.quantity} (NPR ${item.priceNpr})`
                                  )
                                  .join(" · ")
                              : "—"}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ) : (
          <section>
            <div className="admin-section-header">
              <h2>Products &amp; Inventory</h2>
              <input
                type="search"
                className="admin-search"
                placeholder="Search product name or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="admin-filter-bar">
              {[
                { key: "all", label: `All (${adminProducts.length})` },
                { key: "low", label: `Low Stock (${kpis.lowStockCount})` },
                { key: "out", label: `Out of Stock (${kpis.outOfStockCount})` },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`admin-pill ${stockFilter === item.key ? "is-active" : ""}`}
                  onClick={() => setStockFilter(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <form className="admin-create-form" onSubmit={handleCreateSubmit}>
              <input
                type="text"
                placeholder="Product name"
                required
                value={newProduct.name}
                onChange={(e) =>
                  setNewProduct((prev) => ({ ...prev, name: e.target.value }))
                }
              />
              <input
                type="text"
                placeholder="Category"
                value={newProduct.category}
                onChange={(e) =>
                  setNewProduct((prev) => ({ ...prev, category: e.target.value }))
                }
              />
              <input
                type="number"
                min="0"
                placeholder="Price (NPR)"
                required
                value={newProduct.priceNpr}
                onChange={(e) =>
                  setNewProduct((prev) => ({ ...prev, priceNpr: e.target.value }))
                }
              />
              <input
                type="number"
                min="0"
                placeholder="Stock"
                value={newProduct.stock}
                onChange={(e) =>
                  setNewProduct((prev) => ({ ...prev, stock: e.target.value }))
                }
              />
              <input
                type="url"
                placeholder="Image URL (optional)"
                value={newProduct.image}
                onChange={(e) =>
                  setNewProduct((prev) => ({ ...prev, image: e.target.value }))
                }
              />
              <button type="submit" disabled={savingId === "create-product"}>
                {savingId === "create-product" ? "Creating..." : "Create Product"}
              </button>
            </form>

            {filteredProducts.length === 0 ? (
              <p className="admin-empty">No products match the current filter.</p>
            ) : (
              <ul>
                {filteredProducts.map((p) => {
                  const primary = getPrimaryVariant(p);
                  const draft = getDraft(p);
                  const stockNum = Number(primary.stock ?? 0);
                  const stockClass =
                    stockNum <= 0
                      ? "badge-cancelled"
                      : stockNum <= LOW_STOCK_THRESHOLD
                      ? "badge-placed"
                      : "badge-delivered";

                  return (
                    <li key={p._id} className="admin-product-row">
                      <div className="admin-order-meta">
                        <strong>{p.name}</strong>
                        <span className="admin-muted-text">{p.category}</span>
                        <span className={`admin-badge ${stockClass}`}>
                          {stockNum <= 0
                            ? "Out of stock"
                            : stockNum <= LOW_STOCK_THRESHOLD
                            ? `Low (${stockNum})`
                            : "In stock"}
                        </span>
                      </div>
                      <input
                        type="number"
                        min="0"
                        aria-label={`${p.name} price in NPR`}
                        value={draft.priceNpr}
                        onChange={(e) =>
                          updateDraft(p._id, "priceNpr", e.target.value)
                        }
                      />
                      <input
                        type="number"
                        min="0"
                        aria-label={`${p.name} stock quantity`}
                        value={draft.stock}
                        onChange={(e) =>
                          updateDraft(p._id, "stock", e.target.value)
                        }
                      />
                      <button
                        type="button"
                        disabled={savingId === p._id}
                        onClick={() => handleSaveProduct(p)}
                      >
                        {savingId === p._id ? "Saving..." : "Save"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
import React, { useMemo, useState } from "react";

const ORDER_STATUSES = [
  "all",
  "placed",
  "confirmed",
  "dispatched",
  "delivered",
  "cancelled",
];
const LOW_STOCK_THRESHOLD = 5;

// Allowed forward/cancellation transitions; backend remains authoritative (409).
const ALLOWED_NEXT_STATUSES = {
  placed: ["placed", "confirmed", "cancelled"],
  confirmed: ["confirmed", "dispatched", "cancelled"],
  dispatched: ["dispatched", "delivered"],
  delivered: ["delivered"],
  cancelled: ["cancelled"],
};

function getProductKey(product, idx = 0) {
  return product?._id ?? product?.id ?? product?.slug ?? `prod-${idx}`;
}

function getOrderKey(order, idx = 0) {
  return order?._id ?? order?.id ?? order?.orderNumber ?? `ord-${idx}`;
}

function getProductTitle(product) {
  return product?.title || product?.name || "Untitled Piece";
}

function getProductPriceNpr(product) {
  const num = Number(product?.priceNpr ?? product?.price ?? 0);
  return Number.isFinite(num) ? Math.max(0, num) : 0;
}

function normalizeVariants(product) {
  const basePrice = getProductPriceNpr(product);
  const baseImage =
    product?.image ||
    (Array.isArray(product?.images) ? product.images[0] : "") ||
    "";

  if (Array.isArray(product?.variants) && product.variants.length > 0) {
    return product.variants.map((v, idx) => ({
      sku: v.sku || `VAR-${idx + 1}`,
      size: v.size || "Standard",
      colorName: v.colorName || v.color || "Default",
      color: v.color || v.colorName || "Default",
      priceNpr: Math.max(0, Number(v.priceNpr ?? basePrice)),
      stock: Math.max(0, Number(v.stock ?? 0)),
      image: v.image || baseImage,
    }));
  }

  return [
    {
      sku: "DEFAULT",
      size: "Standard",
      colorName: "Default",
      color: "Default",
      priceNpr: basePrice,
      stock: Math.max(0, Number(product?.stock ?? 0)),
      image: baseImage,
    },
  ];
}

function totalProductStock(product) {
  return normalizeVariants(product).reduce(
    (sum, v) => sum + Math.max(0, Number(v.stock || 0)),
    0
  );
}

function csvEscape(val) {
  const s = String(val ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function formatErrorHint(rawError) {
  if (!rawError) return "";
  const text = String(rawError);
  if (/\b409\b|invalid transition|conflict/i.test(text)) {
    return `${text} — Hint (409): Check allowed fulfillment transitions (e.g., placed -> confirmed -> dispatched -> delivered, or cancel before dispatch).`;
  }
  if (/\b429\b|rate limit/i.test(text)) {
    return `${text} — Hint (429): Too many requests; wait briefly before retrying.`;
  }
  if (/\b403\b|forbidden/i.test(text)) {
    return `${text} — Hint (403): Role check rejected this action; re-sync /api/auth/me.`;
  }
  return text;
}

export default function AdminConsole({
  user,
  adminSection = "orders",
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
  const [expandedProductId, setExpandedProductId] = useState(null);
  const [variantDrafts, setVariantDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  const [newProduct, setNewProduct] = useState({
    title: "",
    category: "Women",
    priceNpr: "",
    stock: "",
    image: "",
  });

  const displayError = useMemo(() => formatErrorHint(adminError), [adminError]);

  const kpis = useMemo(() => {
    const activeOrders = adminOrders.filter((o) => o.status !== "cancelled");
    const revenueNpr = activeOrders.reduce(
      (sum, o) => sum + Number(o.totalNpr || 0),
      0
    );
    const pendingCount = adminOrders.filter((o) => o.status === "placed").length;
    const archivedCount = adminProducts.filter(
      (p) => p.isActive === false || p.archived === true
    ).length;

    let lowStockCount = 0;
    let outOfStockCount = 0;
    for (const p of adminProducts) {
      const stock = totalProductStock(p);
      if (stock <= 0) outOfStockCount += 1;
      else if (stock <= LOW_STOCK_THRESHOLD) lowStockCount += 1;
    }

    return {
      totalOrders: adminOrders.length,
      pendingCount,
      revenueNpr,
      lowStockCount,
      outOfStockCount,
      archivedCount,
    };
  }, [adminOrders, adminProducts]);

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

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return adminProducts.filter((p) => {
      const stock = totalProductStock(p);
      const isArchived = p.isActive === false || p.archived === true;
      if (stockFilter === "low" && !(stock > 0 && stock <= LOW_STOCK_THRESHOLD))
        return false;
      if (stockFilter === "out" && stock > 0) return false;
      if (stockFilter === "archived" && !isArchived) return false;
      if (!q) return true;
      const title = getProductTitle(p).toLowerCase();
      return (
        title.includes(q) ||
        String(p.category || "").toLowerCase().includes(q) ||
        String(p.slug || "").toLowerCase().includes(q)
      );
    });
  }, [adminProducts, stockFilter, searchQuery]);

  function getDraftVariants(product, idx = 0) {
    const key = getProductKey(product, idx);
    return variantDrafts[key] ?? normalizeVariants(product);
  }

  function updateVariantField(product, idx, field, value) {
    const key = getProductKey(product, idx);
    const current = getDraftVariants(product, idx).map((v, i) =>
      i === idx
        ? {
            ...v,
            [field]:
              field === "priceNpr" || field === "stock"
                ? Math.max(0, Number(value))
                : value,
          }
        : v
    );
    setVariantDrafts((prev) => ({ ...prev, [key]: current }));
  }

  async function handleSaveVariants(product, idx = 0) {
    const key = getProductKey(product, idx);
    const variants = getDraftVariants(product, idx);
    const primaryPrice = Number(
      variants[0]?.priceNpr ?? getProductPriceNpr(product)
    );
    const totalStock = variants.reduce(
      (sum, v) => sum + Math.max(0, Number(v.stock || 0)),
      0
    );
    setSavingId(key);
    try {
      await onUpdateProduct?.(key, {
        priceNpr: primaryPrice,
        stock: totalStock,
        inStock: totalStock > 0,
        variants,
      });
    } finally {
      setSavingId(null);
    }
  }

  async function handleToggleArchive(product, idx = 0) {
    const key = getProductKey(product, idx);
    const currentlyActive = !(
      product.isActive === false || product.archived === true
    );
    const nextActive = !currentlyActive;
    setSavingId(`archive-${key}`);
    try {
      await onUpdateProduct?.(key, {
        isActive: nextActive,
        archived: !nextActive,
      });
    } finally {
      setSavingId(null);
    }
  }

  async function handleStatusChange(order, idx, nextStatus) {
    const key = getOrderKey(order, idx);
    setSavingId(key);
    try {
      await onUpdateOrderStatus?.(key, nextStatus);
    } finally {
      setSavingId(null);
    }
  }

  function handleExportOrdersCsv() {
    const headers = [
      "orderNumber",
      "status",
      "paymentMethod",
      "paymentStatus",
      "deliveryZone",
      "totalNpr",
      "recipientName",
      "phone",
      "city",
      "address",
      "items",
    ];
    const rows = filteredOrders.map((o) => {
      const itemsSummary = Array.isArray(o.items)
        ? o.items
            .map(
              (i) =>
                `${i.title || i.name} x${i.quantity} (${i.priceNpr ?? i.price ?? 0})`
            )
            .join("; ")
        : "";
      return [
        o.orderNumber,
        o.status,
        o.paymentMethod,
        o.paymentStatus,
        o.deliveryZone,
        o.totalNpr ?? 0,
        o.shippingAddress?.name || "",
        o.shippingAddress?.phone || "",
        o.shippingAddress?.city || "",
        o.shippingAddress?.address || "",
        itemsSummary,
      ]
        .map(csvEscape)
        .join(",");
    });

    const csv = [headers.join(","), ...rows].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `sisterhood-orders-${statusFilter}-${stamp}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function handleCreateSubmit(e) {
    e.preventDefault();
    if (!newProduct.title.trim() || newProduct.priceNpr === "") return;
    const priceNpr = Math.max(0, Number(newProduct.priceNpr));
    const stock = Math.max(0, Number(newProduct.stock || 0));
    const image = newProduct.image.trim();
    const title = newProduct.title.trim();
    const category = newProduct.category.trim() || "Women";

    setSavingId("create-product");
    try {
      await onCreateProduct?.({
        title,
        name: title,
        category,
        priceNpr,
        stock,
        inStock: stock > 0,
        isActive: true,
        archived: false,
        image,
        images: image ? [image] : [],
        variants: [
          {
            sku: "STD-1",
            size: "Standard",
            colorName: "Default",
            color: "Default",
            priceNpr,
            stock,
            image,
          },
        ],
      });
      setNewProduct({
        title: "",
        category: "Women",
        priceNpr: "",
        stock: "",
        image: "",
      });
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
              setAdminSection?.("orders");
              setSearchQuery("");
            }}
          >
            Orders ({adminOrders.length})
          </button>
          <button
            type="button"
            className={adminSection === "products" ? "is-active" : ""}
            onClick={() => {
              setAdminSection?.("products");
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
        {displayError && (
          <div role="alert" className="admin-alert-row">
            <span>{displayError}</span>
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
            <small>Low Stock (less than or equal to {LOW_STOCK_THRESHOLD})</small>
            <strong>{kpis.lowStockCount}</strong>
          </div>
          <div>
            <small>Out of Stock</small>
            <strong>{kpis.outOfStockCount}</strong>
          </div>
          <div>
            <small>Archived</small>
            <strong>{kpis.archivedCount}</strong>
          </div>
        </div>

        {adminSection === "orders" ? (
          <section>
            <div className="admin-section-header">
              <h2>Orders Fulfillment</h2>
              <div className="admin-topbar-actions">
                <input
                  type="search"
                  className="admin-search"
                  placeholder="Search order #, phone, zone, customer..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button
                  type="button"
                  onClick={handleExportOrdersCsv}
                  disabled={filteredOrders.length === 0}
                >
                  Export CSV ({filteredOrders.length})
                </button>
              </div>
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
                    className={`admin-pill ${
                      statusFilter === status ? "is-active" : ""
                    }`}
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
                {filteredOrders.map((o, idx) => {
                  const orderKey = getOrderKey(o, idx);
                  const isExpanded = expandedOrderId === orderKey;
                  const allowed =
                    ALLOWED_NEXT_STATUSES[o.status] || ORDER_STATUSES.slice(1);
                  const options = Array.from(new Set([o.status, ...allowed]));

                  return (
                    <li key={orderKey} className="admin-order-card">
                      <div className="admin-order-row-main">
                        <div className="admin-order-meta">
                          <strong>{o.orderNumber}</strong>
                          <span className={`admin-badge badge-${o.status}`}>
                            {o.status}
                          </span>
                          <span className="admin-muted-text">
                            NPR {Number(o.totalNpr || 0).toLocaleString("en-NP")}{" "}
                            · {o.paymentMethod} ({o.paymentStatus}) ·{" "}
                            {o.deliveryZone}
                          </span>
                        </div>

                        <div className="admin-order-actions">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedOrderId(isExpanded ? null : orderKey)
                            }
                          >
                            {isExpanded ? "Hide" : "Details"}
                          </button>
                          <select
                            value={o.status}
                            disabled={savingId === orderKey}
                            onChange={(e) =>
                              handleStatusChange(o, idx, e.target.value)
                            }
                          >
                            {options.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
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
                                      `${item.title || item.name} x ${
                                        item.quantity
                                      } (NPR ${item.priceNpr ?? item.price ?? 0})`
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
                placeholder="Search product title, category, or slug..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="admin-filter-bar">
              {[
                { key: "all", label: `All (${adminProducts.length})` },
                { key: "low", label: `Low Stock (${kpis.lowStockCount})` },
                { key: "out", label: `Out of Stock (${kpis.outOfStockCount})` },
                { key: "archived", label: `Archived (${kpis.archivedCount})` },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`admin-pill ${
                    stockFilter === item.key ? "is-active" : ""
                  }`}
                  onClick={() => setStockFilter(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <form className="admin-create-form" onSubmit={handleCreateSubmit}>
              <input
                type="text"
                placeholder="Product title"
                required
                value={newProduct.title}
                onChange={(e) =>
                  setNewProduct((prev) => ({ ...prev, title: e.target.value }))
                }
              />
              <select
                aria-label="Product category"
                value={newProduct.category}
                onChange={(e) =>
                  setNewProduct((prev) => ({
                    ...prev,
                    category: e.target.value,
                  }))
                }
              >
                <option value="Women">Women</option>
                <option value="Men">Men</option>
                <option value="Accessories">Accessories</option>
                <option value="Footwear">Footwear</option>
              </select>
              <input
                type="number"
                min="0"
                placeholder="Price (NPR)"
                required
                value={newProduct.priceNpr}
                onChange={(e) =>
                  setNewProduct((prev) => ({
                    ...prev,
                    priceNpr: e.target.value,
                  }))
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
                {savingId === "create-product"
                  ? "Creating..."
                  : "Create Product"}
              </button>
            </form>

            {filteredProducts.length === 0 ? (
              <p className="admin-empty">No products match the current filter.</p>
            ) : (
              <ul>
                {filteredProducts.map((p, idx) => {
                  const productKey = getProductKey(p, idx);
                  const title = getProductTitle(p);
                  const variants = getDraftVariants(p, idx);
                  const stockNum = variants.reduce(
                    (sum, v) => sum + Math.max(0, Number(v.stock || 0)),
                    0
                  );
                  const isArchived =
                    p.isActive === false || p.archived === true;
                  const isExpanded = expandedProductId === productKey;
                  const stockClass = isArchived
                    ? "badge-cancelled"
                    : stockNum <= 0
                      ? "badge-cancelled"
                      : stockNum <= LOW_STOCK_THRESHOLD
                        ? "badge-placed"
                        : "badge-delivered";

                  return (
                    <li key={productKey} className="admin-order-card">
                      <div className="admin-order-row-main">
                        <div className="admin-order-meta">
                          <strong>{title}</strong>
                          <span className="admin-muted-text">{p.category}</span>
                          <span className={`admin-badge ${stockClass}`}>
                            {isArchived
                              ? "Archived"
                              : stockNum <= 0
                                ? "Out of stock"
                                : stockNum <= LOW_STOCK_THRESHOLD
                                  ? `Low (${stockNum})`
                                  : `In stock (${stockNum})`}
                          </span>
                          <span className="admin-muted-text">
                            {variants.length} variant(s)
                          </span>
                        </div>

                        <div className="admin-order-actions">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedProductId(
                                isExpanded ? null : productKey
                              )
                            }
                          >
                            {isExpanded ? "Close Variants" : "Edit Variants"}
                          </button>
                          <button
                            type="button"
                            disabled={savingId === `archive-${productKey}`}
                            onClick={() => handleToggleArchive(p, idx)}
                          >
                            {savingId === `archive-${productKey}`
                              ? "Updating..."
                              : isArchived
                                ? "Restore"
                                : "Archive"}
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="admin-order-details">
                          {variants.map((v, vIdx) => (
                            <div
                              key={`${productKey}-${v.sku}-${vIdx}`}
                              className="admin-order-row-main"
                            >
                              <span>
                                <strong>{v.size}</strong> / {v.colorName} (
                                {v.sku})
                              </span>
                              <div className="admin-order-actions">
                                <input
                                  type="number"
                                  min="0"
                                  aria-label={`${title} variant ${
                                    vIdx + 1
                                  } price NPR`}
                                  value={v.priceNpr}
                                  onChange={(e) =>
                                    updateVariantField(
                                      p,
                                      vIdx,
                                      "priceNpr",
                                      e.target.value
                                    )
                                  }
                                />
                                <input
                                  type="number"
                                  min="0"
                                  aria-label={`${title} variant ${
                                    vIdx + 1
                                  } stock`}
                                  value={v.stock}
                                  onChange={(e) =>
                                    updateVariantField(
                                      p,
                                      vIdx,
                                      "stock",
                                      e.target.value
                                    )
                                  }
                                />
                              </div>
                            </div>
                          ))}
                          <div className="admin-order-actions">
                            <button
                              type="button"
                              disabled={savingId === productKey}
                              onClick={() => handleSaveVariants(p, idx)}
                            >
                              {savingId === productKey
                                ? "Saving..."
                                : "Save Variants"}
                            </button>
                          </div>
                        </div>
                      )}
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
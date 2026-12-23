# Sisterhood

A full-stack MERN e-commerce application built for the Nepal market, featuring a responsive React storefront, a role-protected Admin Console with multi-variant inventory management, and an Express/MongoDB REST API.

- **Live Storefront:** https://sisterhood-website.vercel.app
- **Backend API:** https://sisterhood.onrender.com/api
- **Repository:** https://github.com/sahilkapali/sisterhood

## Features

- **Storefront:** Browse active, non-archived products with category filtering, variant selection (`colorName`, size, NPR pricing, stock availability), cart, checkout, and JWT-based authentication.
- **Admin Console (`AdminConsole.jsx`):**
  - KPI strip for orders, pending fulfillment, active revenue (NPR), low/out-of-stock alerts, and archived count.
  - Order search, status filter pills (`placed`, `confirmed`, `dispatched`, `delivered`, `cancelled`), expandable details, transition guards, and **CSV export**.
  - Per-variant price/stock editing (`colorName` preserved) and **soft-archive / restore** toggles.
  - Contextual error hints for `403`, `409`, and `429` responses.
- **Backend & Data Integrity:**
  - Express (ESM) + Mongoose API with `Product` variant schemas and `isActive`/`archived` flags.
  - Public catalog routes automatically exclude archived items.
  - Atomic `variants.$.stock` updates on checkout and order cancellation/restock.
  - Protected admin routes (`protect` + `adminOnly`) with explicit `PATCH` field allowlists and variant sanitization.
- **CI & Hygiene:** `.gitattributes` (LF line endings) and GitHub Actions (`.github/workflows/ci.yml`) running `node --check` on `server/` and Vite production builds on `my-react-app/`.

## Tech Stack

- **Frontend:** React, Vite, CSS (`adminConsole.css`)
- **Backend:** Node.js (ESM), Express, Mongoose, MongoDB
- **Auth & Deploy:** JWT (`jsonwebtoken`), `bcryptjs`, Vercel (frontend), Render (backend), GitHub Actions

## Project Structure

```text
sisterhood/
├── .github/workflows/ci.yml       # Backend syntax check + Vite build
├── .gitattributes                 # LF line-ending normalization
├── my-react-app/                  # React + Vite frontend
│   └── src/
│       ├── components/AdminConsole.jsx
│       ├── styles/adminConsole.css
│       └── App.jsx
└── server/                        # Express + MongoDB backend (ESM)
    ├── middleware/                # auth.js, adminOnly.js
    ├── models/Product.js          # Variant schema + isActive/archived
    ├── routes/                    # auth, product, order, adminProduct, adminOrder
    └── seed.js
```

## Environment Variables

- **`server/.env`:** `PORT=5000`, `MONGO_URI=...`, `JWT_SECRET=...`
- **`my-react-app/.env`:** `VITE_API_URL=http://localhost:5000/api` (use `https://sisterhood.onrender.com/api` for production)

## Local Setup

1. **Backend (`server/`):**
   ```bash
   cd server
   npm install
   node seed.js   # optional
   npm run dev
   ```
2. **Frontend (`my-react-app/`):**
   ```bash
   cd my-react-app
   npm install
   npm run dev
   ```

## Key API Routes

- `GET /api/products` & `GET /api/products/:id` — Public catalog (excludes archived items)
- `POST /api/orders` — Checkout with atomic `variants.$.stock` decrement
- `GET/POST/PATCH/DELETE /api/admin/products` — Admin CRUD, variant sanitization, soft-archive (`?hard=true` for permanent delete)
- `GET/PATCH /api/admin/orders` — Order fulfillment & cancellation restock

## Verification & Build

```bash
node --check server/models/Product.js
node --check server/routes/productRoutes.js
node --check server/routes/adminProductRoutes.js
cd my-react-app && npm run build
```

## Author

**Sahil Kapali** — [GitHub](https://github.com/sahilkapali) · [LinkedIn](https://www.linkedin.com/in/sahil-kapali-2694a0411/)
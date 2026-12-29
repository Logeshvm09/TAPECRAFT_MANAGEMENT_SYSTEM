# Bluemoon Tapes — B2B Manufacturing Website & Admin Management System

Full-stack B2B corporate manufacturing website and administrative management system for **Bluemoon Tapes** (Tirupur, Tamil Nadu).

---

## Technology Stack

- **Frontend:** React.js (`19`), JavaScript, Tailwind CSS (`v4`), Three.js, React Router, Vite
- **Backend:** Node.js, Express.js
- **Database:** MongoDB, Mongoose

---

## Folder Structure

```text
bluemoon-tapes/
├── client/                     # React + Tailwind CSS + Three.js frontend (Vite)
│   ├── public/
│   │   ├── favicon.svg         # Recreated BPS vector emblem
│   │   └── assets/
│   │       ├── branding/       # High-res SVG & transparent PNG logos (light/dark/mark)
│   │       ├── hero/           # Nature-inspired corporate manufacturing backdrop
│   │       └── media/          # Extracted genuine product & machinery photos
│   └── src/
│       ├── components/         # Common UI, forms, Three.js showcase, admin modals, layouts
│       ├── context/            # AuthContext, SiteContentContext
│       ├── data/               # Verified company details & extracted asset manifests
│       ├── hooks/              # Route-level SEO meta hook (useDocumentMeta)
│       ├── pages/
│       │   ├── public/         # Home, About, Products, Customization, Industries, Manufacturing, Quality, Quote, Sample, Contact, Resources
│       │   └── admin/          # Dashboard Analytics, Products, Categories, Enquiries, Samples, Customers, Content, Media, Users, Account Security
│       ├── routes/             # AppRoutes (public & role-guarded admin routes)
│       ├── services/           # REST API & auth token helpers
│       └── utils/              # Form validation & helpers
├── server/                     # Node.js + Express + Mongoose backend
│   ├── src/
│   │   ├── config/             # Environment & MongoDB connection config
│   │   ├── controllers/        # Auth, Analytics, Categories, Products, Enquiries, Samples, Customizations, Customers, Content, Media/Uploads, Users
│   │   ├── middleware/         # JWT auth & RBAC, parameterized Multer uploads, centralized error handler
│   │   ├── models/             # Mongoose schemas
│   │   ├── routes/             # Express route modules
│   │   ├── scripts/            # Interactive admin setup & labeled test seed utilities
│   │   └── utils/              # asyncHandler, httpError, validators & sanitization helpers
│   ├── uploads/                # Local uploaded assets (products, datasheets, media, artwork — gitignored)
│   ├── .env.example
│   └── server.js
└── docs/                       # REST API & Database Schema documentation
    ├── API.md
    └── DATABASE.md
```

---

## Local Installation & Startup

### Prerequisites
- Node.js (LTS v20+ or v22+) and npm
- Running MongoDB Community Server instance (`mongodb://127.0.0.1:27017`)

### 1. Backend Setup
```powershell
cd server
npm install
copy .env.example .env
```
Edit `server/.env` and configure:
- `MONGO_URI` — MongoDB connection URI (`mongodb://127.0.0.1:27017/bluemoon_tapes` locally)
- `CLIENT_ORIGIN` — Exact frontend origin (`http://localhost:5173` locally, exact HTTPS origin in production)
- `JWT_SECRET` — Strong random secret (minimum 32 characters; enforced at startup in `production`)
- `ADMIN_SETUP_TOKEN` — Optional shared secret required when completing the one-time super-admin setup

Start the backend API:
```powershell
npm run dev
```
The server listens on `http://localhost:5000` (`GET /api/health`).

### 2. Frontend Setup
```powershell
cd client
npm install
npm run dev
```
The frontend runs on `http://localhost:5173` and proxies `/api` and `/uploads` requests to `http://localhost:5000`.

### 3. Production Frontend Build
```powershell
cd client
npm run build
```

---

## Admin Initialization & Role-Based Access Control (RBAC)

No default administrator account or password is ever hardcoded in source files.

- **One-Time Setup UI:** When `0` `AdminUser` documents exist in MongoDB, `http://localhost:5173/admin/login` displays the **Initial Super-Admin Setup** form (`POST /api/auth/setup`), locked atomically via an in-memory mutex and a unique database index (`initialSetupLock`).
- **Interactive CLI Utility:** `cd server && npm run create-admin`
- **Roles:**
  - `super_admin` — Full operational access plus admin user & role management (`/api/users`, `/admin/users`).
  - `admin` — Manage categories, products, enquiries, sample requests, custom printing requests, CMS content, media uploads/deletes, and customer history.
  - `editor` — Create/edit categories, products, CMS content, and upload media; read-only queue access; cannot manage users, update enquiry/sample statuses, or delete records.
- **Password Rotation:** Any signed-in administrator can rotate their password via `/admin/security` (`POST /api/auth/change-password`). Password complexity requires 10+ characters, uppercase, lowercase, digit, and special character.

---

## Documentation

- **API Inventory:** [docs/API.md](./docs/API.md)
- **Database Models & Relationships:** [docs/DATABASE.md](./docs/DATABASE.md)

---

## Production Deployment Preparation Checklist

Do not deploy without reviewing every item below:

1. Set `NODE_ENV=production` in `server/.env`.
2. Set a cryptographically strong random `JWT_SECRET` (32+ characters; server startup refuses to boot in production otherwise).
3. Configure `CLIENT_ORIGIN` to the exact HTTPS frontend origin (never `*`).
4. Replace any temporary development admin credentials via `/admin/security` or `/admin/users` before accepting public traffic.
5. Set `ADMIN_SETUP_TOKEN` if deploying to an empty database.
6. Terminate HTTPS at a reverse proxy (Nginx / cloud load balancer) forwarding `/api` and `/uploads` to Node/Express (`app.set('trust proxy', 1)` enables accurate rate limiting behind proxies).
7. Serve the built `client/dist/` static output over HTTPS and mount persistent disk/volume storage for `server/uploads/` (`products`, `datasheets`, `media`, `artwork`).
8. Enable MongoDB authentication, TLS, and regular automated backups.

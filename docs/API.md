# Bluemoon Tapes — REST API Documentation

Base URL (development): `http://localhost:5000` (proxied at `/api` and `/uploads` from Vite `http://localhost:5173`).

Protected endpoints require header:
```http
Authorization: Bearer <jwt_token>
```

---

## 1. Health Check
- `GET /api/health` *(Public)* — Returns service uptime and live MongoDB connection status (`200` connected, `503` degraded).

## 2. Authentication (`/api/auth`)
- `GET /api/auth/setup-status` *(Public)* — Returns `{ status: "ok", isInitialized: boolean }`.
- `POST /api/auth/setup` *(One-time, rate-limited: 25/15m)* — Creates initial `super_admin` when `0` admin users exist (`403` once initialized).
- `POST /api/auth/login` *(Public, rate-limited: 25/15m)* — Verifies credentials via `bcryptjs`, updates `lastLoginAt`, returns `{ token, admin }`.
- `GET /api/auth/me` *(Authenticated)* — Returns signed-in admin profile (`id`, `name`, `email`, `role`, `isActive`).
- `POST /api/auth/change-password` *(Authenticated, rate-limited: 25/15m)* — Verifies `currentPassword` and enforces strong password complexity before updating hash.

## 3. Admin Users (`/api/users` — `super_admin` only)
- `GET /api/users` — Lists all admin accounts (never returns `passwordHash`).
- `POST /api/users` — Creates `super_admin`, `admin`, or `editor` account.
- `PATCH /api/users/:id` — Updates `name`, `email`, `role`, `isActive`, or resets password; blocks demoting/deactivating the last active `super_admin`.
- `DELETE /api/users/:id` — Deletes admin account; blocks deleting own account or the last active `super_admin` (`409`).

## 4. Product Categories (`/api/categories`)
- `GET /api/categories` *(Public; `optionalAuth`)* — Returns active categories (`?includeInactive=true` for authenticated admins).
- `GET /api/categories/:idOrSlug` *(Public; `optionalAuth`)* — Fetches category by ObjectId or slug.
- `POST /api/categories` *(`super_admin | admin | editor`)* — Creates category (`name`, optional `slug`, `description`, `image { url, alt }`, `displayOrder`, `isActive`).
- `PUT /api/categories/:id` *(`super_admin | admin | editor`)* — Updates category.
- `DELETE /api/categories/:id` *(`super_admin | admin`)* — Deletes category; returns `409 Conflict` when linked `Product` records exist.

## 5. Products (`/api/products`)
- `GET /api/products` *(Public; `optionalAuth`)* — Supports `?page=`, `?limit=`, `?category=`, `?search=`, `?featured=true`, and `?includeInactive=true` (admin).
- `GET /api/products/:idOrSlug` *(Public; `optionalAuth`)* — Populated product details including `availableSizes`, `availableColours`, `moq`, `datasheet`, `specifications`, `applications`, `images`, and `viewerConfig`.
- `POST /api/products` *(`super_admin | admin | editor`)* — Creates product with sanitized inputs and category verification.
- `PUT /api/products/:id` *(`super_admin | admin | editor`)* — Updates product fields and optional datasheet/images.
- `DELETE /api/products/:id` *(`super_admin | admin`)* — Deletes product and removes unreferenced local product images and datasheet PDFs.

## 6. File Uploads & Media Library (`/api/uploads`)
All uploaded files are validated by both MIME allowlist and binary magic bytes (`JPEG`, `PNG`, `WebP`, `%PDF-`) with UUID filenames and path-traversal checks. Static `/uploads` responses include `X-Content-Type-Options: nosniff`; `/uploads/artwork` sets `Content-Disposition: attachment`.
- `POST /api/uploads/artwork` *(Public, rate-limited: 20/15m)* — Multipart `artwork` (JPEG/PNG/WebP/PDF, max 5 MB, max 3 files).
- `POST /api/uploads/products` *(`super_admin | admin | editor`)* — Multipart `images` (JPEG/PNG/WebP, max 5 MB, max 6 files).
- `DELETE /api/uploads/products/:filename` *(`super_admin | admin`)* — Deletes uploaded product image.
- `POST /api/uploads/datasheets` *(`super_admin | admin | editor`)* — Multipart `datasheet` (PDF only, max 10 MB).
- `DELETE /api/uploads/datasheets/:filename` *(`super_admin | admin`)* — Deletes uploaded datasheet PDF.
- `GET /api/uploads/media` *(Authenticated)* — Lists files across `products`, `media`, `datasheets`, `artwork` with live database usage references.
- `POST /api/uploads/media` *(`super_admin | admin | editor`)* — Multipart `files` (JPEG/PNG/WebP/PDF, max 10 MB, max 6 files).
- `DELETE /api/uploads/media/:folder/:filename` *(`super_admin | admin`)* — Deletes file; returns `409 Conflict` if referenced by `Product`, `ProductCategory`, `SiteContent`, or `CustomizationRequest`.

## 7. B2B Enquiries (`/api/enquiries`)
- `POST /api/enquiries` *(Public, rate-limited: 25/15m)* — Validates quote/contact enquiry fields and optional active `product`/`category`, strips admin-only fields, forces `status: "new"` and initial `statusHistory`.
- `GET /api/enquiries` *(Authenticated)* — Filterable by `?status=`, `?search=`, pagination, and `countsByStatus`.
- `GET /api/enquiries/:id` *(Authenticated)* — Detailed enquiry with populated references and `statusHistory`.
- `PATCH /api/enquiries/:id` *(`super_admin | admin`)* — Updates workflow status (`new | pending | in_progress | quotation_sent | completed | rejected` + legacy statuses), `adminNotes`, and appends `statusHistory`.
- `DELETE /api/enquiries/:id` *(`super_admin | admin`)* — Deletes enquiry.

## 8. Sample Requests (`/api/samples`)
- `POST /api/samples` *(Public, rate-limited: 25/15m)* — Validates customer contact, sample quantity, phone, delivery address (`line1`, `city`, `state`, `postalCode`, `country`), forces `status: "pending"`.
- `GET /api/samples` *(Authenticated)* — Filterable list with `countsByStatus` and pagination.
- `GET /api/samples/:id` *(Authenticated)* — Single populated sample request.
- `PATCH /api/samples/:id` *(`super_admin | admin`)* — Updates status (`pending | approved | rejected | dispatched | delivered`), `trackingInfo`, `adminNotes`, and appends `statusHistory`.
- `DELETE /api/samples/:id` *(`super_admin | admin`)* — Deletes sample request.

## 9. Customization Requests (`/api/customizations`)
- `POST /api/customizations` *(Public, rate-limited: 25/15m)* — Validates tape size, quantity, printing options, and verified `/uploads/artwork/...` URLs; forces `status: "new"`.
- `GET /api/customizations` *(Authenticated)* — Lists custom requests with search, status filters, and counts.
- `GET /api/customizations/:id` *(Authenticated)* — Single customization record.
- `PATCH /api/customizations/:id` *(`super_admin | admin`)* — Updates status (`new | pending | in_review | in_progress | quoted | completed | rejected`), `adminNotes`, and `statusHistory`.
- `DELETE /api/customizations/:id` *(`super_admin | admin`)* — Deletes customization request and cleans up orphan artwork files.

## 10. Customer Aggregation (`/api/customers`)
- `GET /api/customers` *(Authenticated)* — Aggregates unique customers by email across `Enquiry`, `SampleRequest`, and `CustomizationRequest` with `?search=` & pagination.
- `GET /api/customers/:email` *(Authenticated)* — Returns unified customer profile and chronological history across all three request collections.

## 11. Dashboard Analytics (`/api/analytics`)
- `GET /api/analytics/dashboard` *(Authenticated)* — Computes real-time KPI card counts, enquiry & sample status distributions, 6-month enquiry volume buckets, recent activities, and recent enquiries directly from MongoDB.

## 12. Website Content CMS (`/api/content`)
- `GET /api/content` *(Public; `optionalAuth`)* — Returns published sections sorted by `displayOrder`, `sectionKey`; supports `?category=` and admin `?includeUnpublished=true`.
- `GET /api/content/:sectionKey` *(Public; `optionalAuth`)* — Gets section by snake_case key.
- `PUT /api/content/:sectionKey` *(`super_admin | admin | editor`)* — Upserts content section (`title`, `subtitle`, `body`, `category`, `tags`, `displayOrder`, `items`, sanitized `metadata`, `isPublished`).
- `DELETE /api/content/:sectionKey` *(`super_admin | admin`)* — Deletes CMS section.

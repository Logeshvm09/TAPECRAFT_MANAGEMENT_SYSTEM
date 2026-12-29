# Bluemoon Tapes — Database Models & Relationships

Database: `bluemoon_tapes` (MongoDB via Mongoose).

---

## Collections Overview

### 1. `ProductCategory` (`productcategories`)
- `name`: `String` (required, unique, trimmed, 2–80 chars)
- `slug`: `String` (required, unique, lowercase URL-safe slug)
- `description`: `String` (optional, max 500 chars)
- `image`: `{ url: String, alt: String }` (optional, validated against uploaded/local/http(s) URLs)
- `displayOrder`: `Number` (default `0`, min `0`)
- `isActive`, `isTestRecord`: `Boolean`
- `timestamps`: `createdAt`, `updatedAt`
- **Indexes:** `{ isActive: 1, displayOrder: 1 }`

### 2. `Product` (`products`)
- `name`: `String` (required, 2–120 chars)
- `slug`: `String` (required, unique, lowercase)
- `sku`: `String` (optional, uppercase, sparse unique)
- `category`: `ObjectId` -> ref `ProductCategory` (required)
- `shortDescription`, `description`: `String` (optional)
- `availableSizes`: `[String]` (optional)
- `availableColours`: `[String]` (optional)
- `moq`: `String` (optional)
- `datasheet`: `{ url, filename, title, uploadedAt }` (optional PDF metadata)
- `specifications`: `[{ label, value, unit }]` (optional)
- `customAttributes`: `Map<String>` (optional, sanitized)
- `applications`: `[String]` (optional)
- `images`: `[{ url, alt }]`
- `viewerConfig`: `{ colorHex, coreColorHex, opacity }`
- `isFeatured`, `isActive`, `isTestRecord`: `Boolean`
- `timestamps`: `createdAt`, `updatedAt`
- **Indexes:** `{ category: 1, isActive: 1 }`, `{ isFeatured: 1, isActive: 1 }`, text index on `name`, `shortDescription`, `description`

### 3. `Enquiry` (`enquiries`)
- `companyName`, `contactName`, `email`, `message`: `String` (required, validated)
- `phone`, `location`, `subject`, `estimatedQuantity`, `requiredQuantity`, `tapeSize`: `String` (optional)
- `enquiryType`: `String` enum `['quote', 'general', 'contact', 'customization']` (default `'quote'`)
- `customizationRequirements`, `printingOptions`: `String` (optional)
- `artworkFiles`: `[{ url, filename, originalName, mimeType, size }]` (optional)
- `product`: `ObjectId` -> ref `Product` (optional)
- `category`: `ObjectId` -> ref `ProductCategory` (optional)
- `status`: `String` enum `['new', 'pending', 'in_review', 'in_progress', 'quoted', 'quotation_sent', 'completed', 'closed', 'rejected']` (default `'new'`)
- `statusHistory`: `[{ status, note, changedBy, changedAt }]`
- `adminNotes`: `String`
- `updatedBy`: `ObjectId` -> ref `AdminUser` (optional)
- `isTestRecord`: `Boolean`
- `timestamps`: `createdAt`, `updatedAt`
- **Indexes:** `{ status: 1, createdAt: -1 }`, `{ email: 1 }`

### 4. `SampleRequest` (`samplerequests`)
- `customerName`, `companyName`, `email`, `phone`, `sampleQuantity`: `String` (required)
- `product`: `ObjectId` -> ref `Product` (optional), `category`: `ObjectId` -> ref `ProductCategory` (optional)
- `productLabel`, `tapeSize`, `additionalRequirements`, `trackingInfo`, `adminNotes`: `String` (optional)
- `deliveryAddress`: `{ line1 (required), city, state, postalCode, country }`
- `status`: `String` enum `['pending', 'approved', 'rejected', 'dispatched', 'delivered']` (default `'pending'`)
- `statusHistory`: `[{ status, note, changedBy, changedAt }]`
- `updatedBy`: `ObjectId` -> ref `AdminUser` (optional)
- `isTestRecord`: `Boolean`
- `timestamps`: `createdAt`, `updatedAt`
- **Indexes:** `{ status: 1, createdAt: -1 }`, `{ email: 1, createdAt: -1 }`

### 5. `CustomizationRequest` (`customizationrequests`)
- `customerName`, `companyName`, `email`, `tapeSize`, `requiredQuantity`: `String` (required)
- `phone`, `baseColor`, `printingOption`, `printColorsCount`, `logoText`, `requirements`, `adminNotes`: `String` (optional)
- `product`: `ObjectId` -> ref `Product` (optional), `category`: `ObjectId` -> ref `ProductCategory` (optional)
- `artworkFiles`: `[{ url, filename, originalName, mimeType, size }]` (strictly validated `/uploads/artwork/...`)
- `status`: `String` enum `['new', 'pending', 'in_review', 'in_progress', 'quoted', 'completed', 'rejected']` (default `'new'`)
- `statusHistory`: `[{ status, note, changedBy, changedAt }]`
- `updatedBy`: `ObjectId` -> ref `AdminUser` (optional)
- `isTestRecord`: `Boolean`
- `timestamps`: `createdAt`, `updatedAt`
- **Indexes:** `{ status: 1, createdAt: -1 }`, `{ email: 1, createdAt: -1 }`

### 6. `AdminUser` (`adminusers`)
- `name`: `String` (required)
- `email`: `String` (required, unique, lowercase)
- `passwordHash`: `String` (required, `select: false`, `bcryptjs` 12 rounds)
- `role`: `String` enum `['super_admin', 'admin', 'editor']` (default `'admin'`)
- `isActive`: `Boolean` (default `true`)
- `initialSetupLock`: `String` (`unique: true, sparse: true` — guarantees atomic single-init lock)
- `lastLoginAt`: `Date` (nullable)
- `timestamps`: `createdAt`, `updatedAt`

### 7. `SiteContent` (`sitecontents`)
- `sectionKey`: `String` (required, unique lowercase snake_case)
- `category`: `String` enum `['general', 'banner', 'about', 'manufacturing', 'quality', 'industry', 'customization', 'blog', 'faq', 'testimonial', 'gallery', 'career', 'policy', 'contact']`
- `tags`: `[String]`, `displayOrder`: `Number`, `publishedAt`: `Date`
- `title`, `subtitle`, `body`: `String` (optional)
- `items`: `[{ label, value, description, imageUrl, link }]` (optional)
- `metadata`: `Map<String>` (optional, sanitized)
- `isPublished`, `isTestRecord`: `Boolean`
- `updatedBy`: `ObjectId` -> ref `AdminUser` (optional)
- `timestamps`: `createdAt`, `updatedAt`

---

## Relationships
- **ProductCategory -> Products (1:N):** `Product.category` references `ProductCategory._id`. Category deletion returns `409 Conflict` if referenced by any product.
- **Product / Category -> Enquiries / SampleRequests / CustomizationRequests (1:N optional):** Optional references linking public submissions to catalogue entities.
- **Unified Customer View (`/api/customers`):** Aggregated dynamically across `Enquiry`, `SampleRequest`, and `CustomizationRequest` by lowercase `email`.
- **AdminUser Audit Trail:** `updatedBy` and `statusHistory[].changedBy` trace administrative actions across queues and CMS sections.

# DigiStore — Final Year Project Explanation

**Project Name:** DigiStore — Autonomous Digital Goods Marketplace  
**Student Name:** Aditya ([@Riyan081](https://github.com/Riyan081))  
**Department:** Computer Engineering  
**Year:** Final Year Capstone Project (2026)  
**GitHub:** [https://github.com/Riyan081/finalyr](https://github.com/Riyan081/finalyr)

---

## 📋 Table of Contents

1. [Project Description](#-project-description)
2. [Motivation](#-motivation)
3. [Problem Statement](#-problem-statement)
4. [Objectives](#-objectives)
5. [Key Features](#-key-features)
6. [System Architecture](#-system-architecture)
7. [Technology Stack](#-technology-stack)
8. [Database Design](#-database-design)
9. [How It Works — Module-wise Explanation](#-how-it-works--module-wise-explanation)
10. [API Endpoints Overview](#-api-endpoints-overview)
11. [Security Measures](#-security-measures)
12. [Results & Achievements](#-results--achievements)
13. [Conclusion](#-conclusion)
14. [Future Work](#-future-work)
15. [References](#-references)

---

## 📝 Project Description

**DigiStore** is a full-stack web platform where **creators** (artists, developers, writers, musicians) can sell their **digital products** (PDFs, software, templates, e-books, design files, music) directly to customers — just like platforms such as Gumroad, Lemon Squeezy, or Payhip.

In simple words: **it's an online marketplace specifically built for selling digital goods** — things you download, not physical items that get shipped to your house.

What makes DigiStore special compared to existing platforms:

- **It protects digital files from piracy** using a built-in DRM (Digital Rights Management) system that watermarks PDFs with the buyer's information so if someone leaks the file, the creator knows exactly who did it.
- **It generates license keys for software products** — just like how you activate Windows or Photoshop with a product key.
- **It supports two payment gateways** — Razorpay for Indian customers (UPI, cards) and Polar.sh for international customers (global cards, Apple Pay, Google Pay) — so creators can sell to anyone in the world.
- **It has a blazing-fast search engine** that finds products even if you make typos.
- **It notifies creators in real-time** via WebSockets whenever someone buys their product.

---

## 💡 Motivation

The digital economy is booming. Millions of creators worldwide sell e-books, courses, templates, software tools, design assets, and more online. But current platforms have serious problems:

1. **High Fees:** Platforms like Gumroad charge 10% + payment processing fees. Small creators lose a huge chunk of their earnings.

2. **No Real Piracy Protection:** Most platforms just hand over the raw file after purchase. Once a buyer downloads a PDF or ZIP, they can share it freely with anyone. The creator has no way to trace who leaked their content.

3. **No Software Licensing Built-In:** If you sell a desktop app or plugin, you need license key verification. Most marketplace platforms don't offer this — creators have to build their own licensing server or pay for third-party services.

4. **Payment Gateway Lock-In:** Most platforms only support Stripe (which has limited UPI support in India). Indian creators struggle with international payments, and international creators can't accept UPI.

5. **Poor Search:** Typing "react templte" (a typo) on most platforms returns zero results. Users give up and leave.

These problems motivated me to build **DigiStore** — a platform that solves all of them in one unified system.

---

## ❗ Problem Statement

> *Existing digital goods marketplaces suffer from high platform fees, lack of server-side anti-piracy protection for downloadable content, absence of built-in cryptographic software licensing, single payment gateway dependency, and poor search experiences with no typo tolerance. There is a need for an autonomous, secure, and creator-friendly digital marketplace that integrates forensic DRM watermarking, cryptographic license key management, multi-gateway payment orchestration, and intelligent search — all within a modern, scalable, full-stack architecture.*

In simpler words: **We need a platform where creators can sell digital goods safely, get paid easily from anywhere in the world, protect their work from piracy, and give their customers a smooth experience.**

---

## 🎯 Objectives

1. **Build a complete digital marketplace** where creators can upload, manage, and sell digital products (PDFs, software, design files, music, etc.).

2. **Implement server-side forensic DRM** — automatically watermark PDF files with the buyer's name, email, and order ID before they download, so leaked copies can be traced back to the source.

3. **Build a cryptographic license key system** — generate unique license keys (like `DIGI-A3KV-9NWP-Q2FH`) for software products and provide API endpoints that desktop/mobile apps can call to verify and activate the license.

4. **Integrate dual payment gateways** — Razorpay (for Indian UPI payments) and Polar.sh (for international card payments) — so the platform works globally without any single-gateway dependency.

5. **Create a fast, typo-tolerant search engine** — using PostgreSQL trigram indexes to deliver search results in under 15 milliseconds, even with spelling mistakes.

6. **Enable real-time notifications** — use WebSockets to instantly notify creators when a sale happens, when a review is posted, or when analytics update.

7. **Design a clean, modern UI** — build a responsive storefront and creator dashboard using Next.js 15 with server components for fast page loads.

8. **Containerize everything with Docker** — make the entire application deployable with a single `docker compose up` command.

---

## ⭐ Key Features

### 1. 🛡️ Server-Side Forensic PDF DRM (Watermarking)

- When a customer buys a PDF product, the server **does NOT send the original file**.
- Instead, it streams the PDF into memory, stamps a diagonal watermark across every page containing:
  - Buyer's email address
  - Unique order ID
  - Purchase timestamp
- The watermark uses 45° rotation and low opacity (18%) so it's visible but doesn't ruin the reading experience.
- **Why this matters:** If someone shares a pirated copy, the creator can see exactly who bought it and leaked it.
- The original file is **never written to disk** during this process — it all happens in memory for security.

### 2. 🔑 Cryptographic License Key System

- When a creator marks a product as "has license keys," every purchase automatically generates a unique key like: `DIGI-A3KV-9NWP-Q2FH`
- The system provides **Gumroad v2-compatible API endpoints**:
  - `POST /api/licenses/verify` — apps call this to check if a license is valid
  - `POST /api/licenses/decrement` — reduces the remaining activation count
  - `POST /api/licenses/disable` — creator can remotely deactivate a license
- Each license has a maximum number of device activations (default: 5), so a buyer can't share one key with unlimited people.
- Keys are generated using **cryptographically secure random bytes** (not simple random numbers).

### 3. 💳 Dual Payment Gateway (Razorpay + Polar.sh)

- **Razorpay** handles domestic Indian payments: UPI QR codes, net banking, Indian credit/debit cards.
- **Polar.sh** handles international payments: Visa/Mastercard worldwide, Apple Pay, Google Pay, with automatic sales tax and VAT calculation.
- The system uses **HMAC-SHA256 webhook verification** to ensure payment notifications are genuine (not forged by attackers).
- An **idempotency system** prevents double-processing of the same payment (e.g., if a webhook fires twice).

### 4. 🔍 Fast Trigram Search Engine

- Uses PostgreSQL's `pg_trgm` extension to perform **fuzzy matching**.
- If a user types "javasript" instead of "javascript," the search still finds the right products.
- Hyphens, punctuation, and extra spaces are normalized before searching.
- Search runs in **under 15 milliseconds** across thousands of products.

### 5. 📡 Real-Time WebSocket Notifications

- A dedicated WebSocket server (`ws-server`) pushes instant events to connected clients.
- Creators get **live sale notifications** — no need to refresh the page.
- Built with the `ws` library for low overhead and high performance.

### 6. 🤖 AI-Powered Features

- **Semantic Search** — understands the meaning behind search queries (e.g., searching "deployment tools" also finds products tagged with "devops" or "docker").
- **AI Copy Generator** — helps creators write product descriptions and marketing copy.
- **Smart Recommendations** — suggests related products to buyers based on what they're viewing.

### 7. 🏪 Full Creator Dashboard

- Creators can:
  - Upload and manage digital products (with file uploads to MinIO/S3 storage)
  - Set pricing (fixed price or "pay what you want")
  - Create product variants (e.g., Basic vs Pro tier)
  - Generate and manage discount codes
  - View analytics (total sales, revenue, views)
  - Manage payouts
  - Set up affiliate programs

### 8. 🛒 Complete Buyer Experience

- Browse/discover products with category filters
- Product detail pages with reviews and ratings
- Checkout with Razorpay or Polar.sh
- Post-purchase download page with DRM-protected files
- License key display for software products
- Order history

---

## 🏗️ System Architecture

DigiStore is built as a **monorepo** (all code lives in one repository) using **Turborepo** for managing multiple apps and shared packages.

```
DigiStore/
├── apps/
│   ├── web/          → Frontend website (Next.js 15)
│   ├── https/        → Backend REST API (Express.js)
│   └── ws-server/    → WebSocket server (real-time events)
├── packages/
│   ├── auth/         → Authentication system (Better Auth)
│   ├── db/           → Database layer (Prisma ORM + PostgreSQL)
│   ├── storage/      → File storage (MinIO / S3)
│   ├── common/       → Shared validation schemas (Zod)
│   ├── ui/           → Shared React components
│   ├── typescript-config/  → TypeScript settings
│   └── eslint-config/      → Code linting rules
├── docker/           → Docker container files
└── docker-compose.yml → Run everything with one command
```

### How the parts connect:

```
  [User's Browser]
       │
       ├──HTTPS──→ [Next.js Frontend] ──→ [Express Backend API]
       │                                        │
       ├──WSS───→ [WebSocket Server]            ├──→ [PostgreSQL Database]
       │                                        ├──→ [MinIO File Storage]
       │                                        ├──→ [Razorpay API]
       │                                        └──→ [Polar.sh API]
```

1. **User opens the website** → Next.js serves the pages (server-side rendered for speed).
2. **User browses products** → Next.js calls the Express API to fetch product data from PostgreSQL.
3. **User buys a product** → API creates a checkout session with Razorpay or Polar.sh.
4. **Payment succeeds** → Payment gateway sends a webhook to our API → API marks the order as completed.
5. **Creator gets notified** → WebSocket server pushes a real-time notification.
6. **User downloads the file** → API fetches the file from MinIO, watermarks it in memory, and sends it to the user.

---

## 🛠️ Technology Stack

| Layer | Technology | Why We Chose It |
|:---|:---|:---|
| **Frontend** | Next.js 15 (React Server Components) | Fast page loads, SEO-friendly, modern React |
| **Styling** | Tailwind CSS | Rapid UI development, consistent design |
| **Backend API** | Express.js (Node.js) | Battle-tested, huge ecosystem, easy to extend |
| **WebSocket** | `ws` library (Node.js) | Lightweight, high-performance real-time events |
| **Database** | PostgreSQL 16 | Reliable, supports trigram search (pg_trgm), JSON fields |
| **ORM** | Prisma 6.6 | Type-safe database queries, easy migrations |
| **Authentication** | Better Auth | Modern auth library with OAuth, 2FA, admin features |
| **File Storage** | MinIO (S3-compatible) | Free, self-hosted, same API as AWS S3 |
| **PDF Watermarking** | pdf-lib | Pure JavaScript PDF manipulation (no native dependencies) |
| **Payments (India)** | Razorpay | Best UPI integration for Indian market |
| **Payments (Global)** | Polar.sh | Merchant of Record — handles global tax automatically |
| **Monorepo Manager** | Turborepo | Parallel builds, smart caching, workspace management |
| **Package Manager** | Bun | 3-4x faster than npm, native TypeScript support |
| **Containerization** | Docker + Docker Compose | One-command deployment of all services |
| **Language** | TypeScript | Type safety across frontend and backend |
| **Validation** | Zod | Runtime type checking for API inputs |

---

## 🗄️ Database Design

The database has **16 tables** in PostgreSQL, designed in **BCNF (Boyce-Codd Normal Form)** to avoid data redundancy:

| Table | Purpose |
|:---|:---|
| `user` | Stores all users (buyers, creators, admins) with roles |
| `session` | Active login sessions for authentication |
| `account` | OAuth accounts (Google, GitHub sign-in) |
| `verification` | Email verification tokens |
| `twoFactor` | Two-factor authentication secrets and backup codes |
| `product` | Digital products with pricing, status, category, tags |
| `product_file` | Files attached to each product (stored in MinIO/S3) |
| `product_variant` | Price variants (e.g., Basic ₹500, Pro ₹1500) |
| `order` | Purchase records with payment details and status |
| `membership` | Subscription/membership records |
| `license_key` | Generated software license keys per order |
| `discount_code` | Percentage or fixed-amount discount codes |
| `affiliate` | Affiliate marketing partnerships |
| `follower` | Creator followers for updates |
| `payout` | Creator payout/withdrawal records |
| `review` | Product reviews and ratings (1–5 stars) |
| `workflow` / `workflow_step` | Automated email sequences on events |

---

## ⚙️ How It Works — Module-wise Explanation

### Module 1: Authentication

- Uses **Better Auth** library with email/password and OAuth (Google, GitHub).
- Passwords are hashed using **Scrypt** (a memory-hard hashing algorithm — much stronger than MD5 or SHA).
- Supports **Two-Factor Authentication (2FA)** with TOTP (authenticator apps like Google Authenticator).
- Role-based access: `user` (buyer), `creator` (seller), `admin` (platform admin).

### Module 2: Product Management

- Creators upload products with a name, description, price, thumbnail, cover image, and category.
- Files are uploaded to **MinIO** (an S3-compatible object storage) via streaming — files never touch the server disk.
- Products can have multiple **variants** (e.g., Starter Pack ₹500, Full Bundle ₹1500).
- Products support **"Pay What You Want"** pricing with a minimum price.
- Each product has a unique slug URL (e.g., `/product/my-awesome-ebook`).

### Module 3: Checkout & Payments

- When a buyer clicks "Buy," the backend creates a payment order:
  - **If Indian currency (INR):** Creates a Razorpay order → buyer pays via UPI QR or card.
  - **If international:** Creates a Polar.sh checkout → buyer pays via Visa/Mastercard/Apple Pay.
- After payment, the gateway sends a **webhook** to our server.
- Server verifies the webhook using **HMAC-SHA256** (to make sure it's really from Razorpay/Polar, not a hacker).
- On verification, the order status is marked as `completed`, and the creator's revenue is updated.

### Module 4: DRM Watermarking

- When a buyer downloads a purchased PDF:
  1. Server fetches the original PDF from MinIO as a byte stream.
  2. Using `pdf-lib`, it adds a diagonal watermark on every page with the buyer's email, order ID, and timestamp.
  3. The watermarked PDF is streamed directly to the buyer's browser.
  4. The original unwatermarked file is **never exposed** — it stays safely in MinIO.

### Module 5: License Key System

- For software products, a unique key `DIGI-XXXX-XXXX-XXXX` is generated on purchase.
- The key uses a safe character set (no easily confused characters like `0/O`, `1/I`).
- Desktop/mobile apps can call the API to verify the key:
  - Check if the key is valid and not disabled.
  - Check if the maximum activation count hasn't been reached.
  - Increment the usage counter on each activation.
- Creators can **disable** a key remotely if a refund is issued.

### Module 6: Search Engine

- Uses PostgreSQL's `pg_trgm` (trigram) extension.
- A trigram breaks words into 3-character chunks: "hello" → "hel", "ell", "llo".
- This allows fuzzy matching: "javscript" still matches "javascript" because they share many trigrams.
- A **GIN index** on product names, descriptions, and tags makes searches extremely fast (under 15ms).

### Module 7: Real-Time WebSocket Server

- A separate microservice running on port `8080`.
- When a sale happens, the API sends an event to the WebSocket server.
- The WebSocket server pushes the notification to the creator's connected browser.
- No polling needed — instant updates.

### Module 8: AI Features

- **Semantic Search:** Expands search queries with related domain terms (e.g., "deploy" also searches for "docker", "kubernetes", "cloud").
- **Copy Generator:** Helps creators write product descriptions using NLP techniques.
- **Recommendations:** Suggests products based on category, tags, and purchase patterns.

---

## 🔗 API Endpoints Overview

The backend exposes **20+ route groups** via Express.js:

| Route Group | Key Endpoints | Purpose |
|:---|:---|:---|
| **Auth** | `/api/auth/*` | Login, signup, OAuth, 2FA |
| **Products** | `GET/POST /api/products` | CRUD for digital products |
| **Checkout** | `POST /api/checkout/razorpay`, `POST /api/checkout/polar` | Initiate payments |
| **Webhooks** | `POST /api/checkout/webhook/razorpay`, `/polar` | Handle payment confirmations |
| **Orders** | `GET /api/orders` | View purchase history |
| **Downloads** | `GET /api/downloads/:token` | Download purchased files |
| **DRM** | `POST /api/drm/stamp` | Watermark PDFs on-the-fly |
| **Licenses** | `POST /api/licenses/verify`, `/decrement`, `/disable` | Software license management |
| **Search** | `GET /api/discover/search` | Trigram-powered product search |
| **Analytics** | `GET /api/analytics/*` | Creator sales analytics |
| **Reviews** | `POST /api/reviews` | Product ratings and reviews |
| **Discounts** | `POST /api/discounts` | Manage discount codes |
| **Uploads** | `POST /api/upload` | Stream files to MinIO/S3 |
| **Admin** | `GET/POST /api/admin/*` | Platform admin controls |
| **AI** | `POST /api/ai/search`, `/recommend`, `/copy` | AI-powered features |

---

## 🔒 Security Measures

| Security Feature | Implementation |
|:---|:---|
| **Password Hashing** | Scrypt (memory-hard, resistant to GPU brute-force) |
| **Session Management** | Cryptographic session tokens with expiry |
| **Webhook Verification** | HMAC-SHA256 signature verification on all payment webhooks |
| **Idempotent Webhooks** | Database-level deduplication to prevent double-processing |
| **CORS Protection** | Strict origin allowlisting |
| **Input Validation** | Zod schemas validate every API input at runtime |
| **Two-Factor Auth** | TOTP-based 2FA with backup codes |
| **DRM Security** | Original files never leave MinIO; watermarking happens in memory |
| **License Key Entropy** | 48-bit CSPRNG — 281 trillion possible combinations |
| **Download Tokens** | Time-limited (24h) signed tokens prevent unauthorized downloads |
| **Role-Based Access** | Middleware checks user/creator/admin roles before each API call |

---

## 📊 Results & Achievements

- **Full working platform** with 20+ API route groups and 16 database tables.
- **DRM watermarking** successfully tested on multi-page PDFs — watermarks appear on every page without degrading file quality.
- **License key system** verified with a Python demo client app that simulates software activation flow.
- **Dual payment gateway** integration tested in sandbox/test mode with both Razorpay and Polar.sh.
- **Trigram search** delivers results in **under 15ms** across a seeded dataset of 20 products.
- **Docker deployment** — entire application (5 services: frontend, backend, WebSocket, PostgreSQL, MinIO) spins up with a single `docker compose up` command.
- **Real-time WebSocket notifications** working for sale events.
- **Comprehensive test suite** — `test-all-routes.js` covers authentication, payments, licensing, DRM, and all CRUD operations.
- **Load testing** performed with `load-test.js` to verify performance under concurrent requests.

---

## ✅ Conclusion

DigiStore successfully demonstrates a **full-stack, production-ready digital goods marketplace** that addresses the major pain points of existing platforms:

1. **Piracy is addressed** through server-side forensic PDF watermarking that embeds buyer identity into every downloaded file — making it traceable if leaked.

2. **Software licensing is built-in** with Gumroad v2-compatible API endpoints, so creators selling software or plugins get a ready-made activation system without third-party dependencies.

3. **Payment flexibility is achieved** through dual-gateway integration (Razorpay for India + Polar.sh for global markets), eliminating single-gateway lock-in and enabling creators to sell worldwide.

4. **Search quality is solved** using PostgreSQL trigram indexes that tolerate typos and deliver sub-15ms results.

5. **Real-time experience** through WebSocket infrastructure that keeps creators instantly updated on sales and activity.

6. **Modern architecture** using a Turborepo monorepo with shared packages ensures code reuse, type safety, and easy maintenance across the frontend, backend, and WebSocket services.

The project proves that a single developer can architect and ship a complex, multi-service platform that rivals commercial solutions — using modern open-source tools and clean architectural principles.

---

## 🔮 Future Work

1. **Mobile App (React Native / Flutter):** Build a companion mobile app for creators to manage products and view analytics on the go.

2. **Email Automation:** Implement the workflow/email sequence system (database tables are already in place) to send automated emails on purchase, signup, or scheduled drip campaigns.

3. **AI-Powered Pricing Suggestions:** Use machine learning to recommend optimal product pricing based on category, competition, and market trends.

4. **Video DRM (HLS Encryption):** Extend DRM protection to video content using HLS (HTTP Live Streaming) with AES-128 encryption for course creators.

5. **Multi-Language Support (i18n):** Internationalize the platform to support multiple languages (Hindi, Spanish, French, etc.).

6. **Advanced Analytics Dashboard:** Add charts showing revenue trends over time, geographic distribution of buyers, and conversion funnels.

7. **Affiliate Tracking System:** Fully implement the affiliate module (database schema already exists) with cookie-based click tracking and automatic commission payouts.

8. **CDN Integration:** Serve product thumbnails and cover images via a CDN (like Cloudflare R2 or AWS CloudFront) for faster global load times.

9. **Stripe Connect Integration:** Add Stripe as a third payment gateway for broader international coverage.

10. **Membership/Subscription Billing:** Implement recurring payment handling for membership-type products with automatic renewal and dunning management.

---

## 📚 References

1. Gumroad Platform — [https://gumroad.com](https://gumroad.com) — Inspiration for the creator marketplace model.
2. Polar.sh Documentation — [https://docs.polar.sh](https://docs.polar.sh) — Merchant of Record payment integration.
3. Razorpay API Documentation — [https://razorpay.com/docs/api](https://razorpay.com/docs/api) — Indian payment gateway integration.
4. Next.js 15 Documentation — [https://nextjs.org/docs](https://nextjs.org/docs) — React Server Components and App Router.
5. Prisma ORM Documentation — [https://www.prisma.io/docs](https://www.prisma.io/docs) — Type-safe database queries.
6. Better Auth — [https://www.better-auth.com](https://www.better-auth.com) — Authentication framework.
7. pdf-lib — [https://pdf-lib.js.org](https://pdf-lib.js.org) — PDF manipulation in JavaScript.
8. PostgreSQL pg_trgm — [https://www.postgresql.org/docs/current/pgtrgm.html](https://www.postgresql.org/docs/current/pgtrgm.html) — Trigram matching for fuzzy search.
9. MinIO Object Storage — [https://min.io](https://min.io) — S3-compatible self-hosted storage.
10. Turborepo — [https://turbo.build](https://turbo.build) — High-performance monorepo build system.
11. Docker Documentation — [https://docs.docker.com](https://docs.docker.com) — Containerization and orchestration.

---

> **Note:** This document is written in simple language for project explanation and viva purposes. For the full technical documentation, refer to [PROJECT_DOCUMENTATION.md](PROJECT_DOCUMENTATION.md) and [PROJECT_BLACK_BOOK.md](PROJECT_BLACK_BOOK.md).

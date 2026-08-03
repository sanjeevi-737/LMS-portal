# LMS — Learning Management System

A production-grade, full-stack Learning Management System (LMS) similar to Udemy, Coursera and Skillshare. Built with a MERN stack, enterprise folder structure, clean architecture, and complete Student / Instructor / Admin portals.

**Status: All 5 phases complete** — auth & accounts, course catalog & learning, instructor portal, payments & coupons, notifications, admin analytics & audit log, and Docker deployment.

---

## Tech Stack

| Layer      | Technology |
|------------|------------|
| Frontend   | React 19, Vite, TypeScript, Tailwind CSS, Redux Toolkit, TanStack Query, React Hook Form, Zod, Axios, React Router |
| Backend    | Node.js, Express, MongoDB, Mongoose, JWT + refresh tokens (httpOnly cookies), Stripe |
| Security   | bcrypt, Helmet, CORS, express-rate-limit, express-mongo-sanitize, express-validator |
| Email      | Nodemailer (SMTP), console fallback in dev |
| Testing    | Jest + Supertest (backend, in-memory MongoDB), frontend `tsc --noEmit` + Vite build |
| DevOps     | Docker + docker-compose (Mongo + API + nginx web) |

---

## Repository Layout

```
.
+-- client/                  # React 19 SPA (Vite + TS + Tailwind)
¦   +-- src/
¦   ¦   +-- api/             # Axios instance + per-feature API modules
¦   ¦   +-- components/      # UI kit + charts (BarChart, RevenueChart)
¦   ¦   +-- context/         # Theme (dark/light) context
¦   ¦   +-- features/        # auth, catalog, learning, dashboard, payments, wishlist, instructor, admin, notifications
¦   ¦   +-- hooks/           # useAuth, typed redux hooks
¦   ¦   +-- layouts/         # MainLayout, AuthLayout, InstructorLayout, AdminLayout
¦   ¦   +-- routes/          # ProtectedRoute / PublicRoute / InstructorRoute / AdminRoute guards
¦   ¦   +-- store/           # Redux Toolkit store + auth slice
¦   ¦   +-- types/           # Shared TS types
¦   +-- Dockerfile           # Multi-stage: node:22 build ? nginx serve
¦   +-- nginx.conf           # SPA fallback + /api + /uploads proxy to api service
+-- server/                  # Express REST API (ESM)
¦   +-- src/
¦   ¦   +-- config/          # env (zod-validated), database connection
¦   ¦   +-- features/        # auth, categories, courses, enrollments, reviews, payments, wishlist, dashboard, instructor, admin, coupons, notifications, audit-log
¦   ¦   +-- middleware/      # auth, RBAC, validation, rate limit, upload, error handler
¦   ¦   +-- models/          # User
¦   ¦   +-- routes/          # API router aggregation
¦   ¦   +-- utils/           # JWT, cookies, email, CSV, pagination, AppError, logger
¦   +-- tests/               # Jest + Supertest integration tests (7 suites)
+-- docker-compose.yml       # mongo + api + web
+-- README.md
```

### Architecture

- **Feature-based structure** — each domain owns its controller, service, repository, routes and validators.
- **Layered separation** — controllers (HTTP) ? services (business logic) ? repository (data access) ? models (Mongoose).
- **Clean errors** — `AppError` + centralized `errorHandler` maps Mongoose/JSON/JWT/Multer errors to consistent JSON responses.
- **Security by default** — passwords bcrypt-hashed (cost 12), JWT access (15m) + rotating refresh (7d) in httpOnly cookies, refresh-token versioning, Helmet, rate limiting, noSQL-injection sanitizer, input validation on every route.

---

## What's Implemented (by phase)

### Phase 1 — Auth & accounts
Zod-validated env config, full auth feature (register, login, logout, refresh rotation, email verification, forgot/reset password, change password, profile update, avatar upload, become-instructor), RBAC middleware, rate limiters, centralized error handler, Jest + Supertest integration tests.

### Phase 2 — Catalog, courses & learning
Categories/subcategories, course search & filters, course builder (modules/lessons, video/text/pdf/quiz/assignment), publish + admin approval workflow, enrollments, progress tracking, reviews & ratings, wishlist, student dashboard with continue-learning.

### Phase 3 — Media & content polish
Cloudinary-backed media uploads, preview lessons, lesson content variants, rich course requirements/outcomes/tags, certificates-ready data model.

### Phase 4 — Payments
Stripe checkout (redirect flow), webhook-driven order fulfillment (pending ? paid), idempotent session handling, order history, instructor revenue analytics (per-course enrollments & earnings), course approval gating for monetization.

### Phase 5 — Coupons, notifications, analytics, audit & deployment
- **Coupons** — admin CRUD (`/api/admin/coupons`), percent/fixed discounts, validity windows, usage limits, applied at checkout (`couponCode` on `/api/payments/checkout`), usage counter incremented idempotently by the payment webhook, stored on the order (`couponCode`, `discountAmount`).
- **Notifications** — in-app notifications for instructors (course approved / rejected with reason), `GET /api/notifications`, `GET /api/notifications/unread-count`, mark-read / mark-all-read with ownership checks; bell in the header with 30s polling; transactional email via `sendCourseStatusEmail`.
- **Admin analytics & export** — 30-day revenue trend (`revenueByDay`) + top courses by revenue on the dashboard, RFC-4180 CSV exports for courses and users (`/api/admin/export/*.csv`) with client-side blob download.
- **Audit log** — every admin action (course approve/reject/feature, user update, coupon create/update/delete) recorded with actor, target and details; browsable/filterable admin screen.
- **Deployment** — Docker: multi-stage client build served by nginx (SPA fallback + `/api` + `/uploads` proxy), API on Node 22, MongoDB 7 with healthcheck, volumes for database and uploads.

---

## Getting Started (development)

Prerequisites: **Node.js = 18** (tested on Node 20/25) and **MongoDB** (local, Docker, or Atlas).

### 1. Environment

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Edit `server/.env` — set `MONGO_URI`, and unique `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` (32+ chars) for anything beyond local dev.

### 2. Database

```bash
docker compose up -d mongo        # MongoDB 7 on localhost:27017
```

Or point `MONGO_URI` at your local MongoDB / MongoDB Atlas cluster.

### 3. Run the backend

```bash
cd server
npm install
npm run dev                 # http://localhost:5000  (API)
```

### 4. Run the frontend

```bash
cd client
npm install
npm run dev                 # http://localhost:5173  (Vite dev server, proxies /api ? :5000)
```

Open http://localhost:5173, register an account, and explore.

---

## Testing

```bash
# Backend integration tests (spins up an in-memory MongoDB automatically)
cd server
npm test                    # 7 suites — auth, catalog, payments, admin, admin-phase5, coupons, notifications

# Frontend type check + production build
cd client
npm run typecheck
npm run build
```

---

## Docker Deployment

The compose stack runs the whole application: **MongoDB 7 ? API (Node 22) ? web (nginx)**.

```bash
# Build and start everything
docker compose up -d --build

# Open the app
#   http://localhost            (web / nginx)
#   http://localhost:5000/api/health  (API)
```

Set production values in a `.env` file next to `docker-compose.yml` (the compose file has safe development defaults):

```bash
API_PORT=5000
WEB_PORT=80
JWT_ACCESS_SECRET=replace-with-a-long-random-string
JWT_REFRESH_SECRET=replace-with-a-long-random-string
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
CLIENT_URL=https://your-domain.com
SERVER_URL=https://your-domain.com
COOKIE_SAMESITE=lax
COOKIE_SECURE=true
```

Notes:
- `web` (nginx) serves the SPA and proxies `/api` and `/uploads` to the `api` service, so no CORS is needed in production.
- The API container persists uploaded media in the `uploads-data` volume.
- The Stripe webhook endpoint is `POST https://your-domain.com/api/payments/webhook` (the nginx proxy forwards it like any other `/api` route).

---

## API Overview

| Method   | Endpoint                                | Auth   | Description |
|----------|-----------------------------------------|--------|-------------|
| POST     | `/api/auth/register`                    | —      | Create account, set auth cookies |
| POST     | `/api/auth/login`                       | —      | Sign in, set auth cookies |
| POST     | `/api/auth/refresh`                     | —      | Rotate access/refresh tokens |
| POST     | `/api/auth/logout`                      | —      | Revoke refresh token, clear cookies |
| POST     | `/api/auth/verify-email`                | —      | Verify email with emailed token |
| POST     | `/api/auth/forgot-password`             | —      | Send password reset link |
| POST     | `/api/auth/reset-password`              | —      | Set new password (with token) |
| GET      | `/api/auth/me`                          | ?      | Current user profile |
| PATCH    | `/api/auth/profile`                     | ?      | Update name |
| PATCH    | `/api/auth/password`                    | ?      | Change password |
| POST     | `/api/auth/avatar`                      | ?      | Upload avatar image (multipart) |
| POST     | `/api/auth/become-instructor`           | ?      | Request instructor role |
| GET      | `/api/categories`                       | —      | Category tree with course counts |
| GET      | `/api/courses`                          | —      | Browse/search/filter courses |
| GET      | `/api/courses/:slug`                    | —      | Course detail (auth-aware) |
| POST     | `/api/courses/:courseId/enroll`         | ?      | Enroll (free courses) |
| POST     | `/api/courses/:courseId/reviews`        | ?      | Create/update review |
| GET      | `/api/courses/:courseId/reviews`        | —      | List reviews |
| POST     | `/api/wishlist/:courseId`               | ?      | Toggle wishlist item |
| POST     | `/api/payments/checkout`                | ?      | Start Stripe checkout (optional `couponCode`) |
| POST     | `/api/payments/webhook`                 | —      | Stripe webhook (order fulfillment) |
| GET      | `/api/payments/orders`                  | ?      | My orders |
| GET      | `/api/payments/orders/:courseId`        | ?      | Order for a course |
| GET      | `/api/dashboard`                        | ?      | Student dashboard |
| GET      | `/api/instructor/dashboard`             | instructor | Instructor analytics |
| GET      | `/api/notifications`                    | ?      | My notifications (paginated) |
| GET      | `/api/notifications/unread-count`       | ?      | Unread notification count |
| PATCH    | `/api/notifications/:id/read`           | ?      | Mark one notification read |
| PATCH    | `/api/notifications/read-all`           | ?      | Mark all notifications read |
| GET      | `/api/admin/dashboard`                  | admin  | Stats, 30-day revenue, top courses |
| GET      | `/api/admin/courses`                    | admin  | List all courses (filters) |
| PATCH    | `/api/admin/courses/:id/approval`       | admin  | Approve/reject (notifies + emails instructor) |
| PATCH    | `/api/admin/courses/:id/feature`        | admin  | Toggle featured |
| GET      | `/api/admin/users`                      | admin  | List all users (filters) |
| PATCH    | `/api/admin/users/:id`                  | admin  | Update role/active/instructor-approved |
| GET      | `/api/admin/audit-logs`                 | admin  | Admin action history (filters) |
| GET      | `/api/admin/export/courses.csv`         | admin  | Full course export (CSV) |
| GET      | `/api/admin/export/users.csv`           | admin  | Full user export (CSV) |
| GET      | `/api/admin/coupons`                    | admin  | List coupons |
| POST     | `/api/admin/coupons`                    | admin  | Create coupon |
| PATCH    | `/api/admin/coupons/:id`                | admin  | Update coupon |
| DELETE   | `/api/admin/coupons/:id`                | admin  | Delete coupon |
| GET      | `/api/health`                           | —      | Health check |

All responses follow `{ success: true, data: ... }` or `{ success: false, message, errors? }`.

---

## Deployment Notes

- **Docker (recommended)** — see the Docker Deployment section above.
- **Backend ? Render**: set `NODE_ENV=production`, `CLIENT_URL` to your frontend domain, `COOKIE_SAMESITE=none` + `COOKIE_SECURE=true` if API and client are on different origins, plus Mongo/Stripe env vars.
- **Frontend ? Vercel**: set `VITE_API_URL` to your API base (e.g. `https://api.example.com`), add SPA rewrite `/* ? /index.html`.
- **Database ? Atlas**: use the Atlas connection string for `MONGO_URI` (white-list Render/Vercel IPs or use VPC peering).

---

## Roadmap

- Socket.IO real-time (chat, forums, live notifications push).
- Quiz auto-grading & certificates with QR verification.
- CI/CD pipelines (GitHub Actions: lint ? test ? build ? deploy).

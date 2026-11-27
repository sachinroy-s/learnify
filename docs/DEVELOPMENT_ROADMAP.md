# Learnify — Development Roadmap & Task Tracker

## 1. Phase-by-Phase Execution Plan
- **Phase 0 – Requirements & Discovery:** Product analysis, gap identification, risk analysis, documentation setup.
- **Phase 1 – System Design:** Architecture, 14 Mongoose models, API contracts, auth/payment/media flows.
- **Phase 2 – Design System:** Design tokens, typography, colors, shadcn/ui primitives, shared layouts.
- **Phase 3 – Project Foundation:** Initialize `client/` (Vite + React + Tailwind + TanStack Query) & `server/` (Express + Mongoose + Swagger + Zod + error handling + health check).
- **Phase 4 – Authentication:** Register, login, logout, refresh token rotation, email verification, password reset, RBAC middleware.
- **Phase 5 – Public Marketplace:** Home, Explore, Categories, Search, Course Details, Instructor Profile, About, Contact, Legal pages.
- **Phase 6 – Instructor System:** Instructor application, dashboard, course builder (sections, lessons, drag/reorder, Cloudinary signed uploads, submit for review).
- **Phase 7 – Admin System:** Admin overview, user management, instructor approvals, course moderation, categories, analytics, audit logs.
- **Phase 8 – Student System:** Student dashboard, free enrollment, My Learning, wishlist, video player + progress + resume, reviews, notifications, certificates.
- **Phase 9 – Payment Integration:** Razorpay order creation, signature verification, webhook handler, idempotent enrollment, payment history.
- **Phase 10 – Testing & Security:** Vitest unit tests, Supertest API integration tests, Playwright E2E tests, security audit, responsive QA.
- **Phase 11 – Deployment:** MongoDB Atlas, Cloudinary, Razorpay live/test config, Render backend, Vercel frontend, smoke tests.

---

## 2. Live Project Task Tracker

Status Legend: `Completed` | `In progress` | `Not started` | `Blocked`

| Phase | Milestone | Status | Notes |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Requirements, Gaps & Risk Analysis | `Completed` | Documented in `REQUIREMENTS.md` |
| **Phase 1** | System Architecture, DB Schema & API Contracts | `Completed` | Documented in `docs/` |
| **Phase 2** | Design System & Layout Specifications | `Completed` | Tokens, UI primitives & PublicLayout created |
| **Phase 3** | Project Foundation (`client/` & `server/`) | `Completed` | Express, Mongoose, Vite, Tailwind, TanStack Query, Swagger |
| **Phase 4** | Authentication & RBAC | `Completed` | User model, HTTP-only JWT cookies, email verify, reset, Auth UI |
| **Phase 5** | Public Marketplace (14 pages) | `Completed` | Categories, Courses, Details, Instructor Profile, Contact, Legal |
| **Phase 6** | Instructor Onboarding & Course Builder | `Completed` | Applications, Cloudinary signed uploads, Course/Section/Lesson builder |
| **Phase 7** | Admin Governance & Analytics | `Completed` | Admin stats, user/app/course moderation, categories, AuditLogs |
| **Phase 8** | Student Learning Experience & Certificates | `Completed` | Enrollment, Video Player, progress/resume, reviews, wishlist, certificates |
| **Phase 9** | Razorpay Payment & Webhooks | `Completed` | Orders, HMAC verification, idempotent webhook fulfillment |
| **Phase 10** | Testing (Vitest, Supertest, Playwright) & Security QA | `Completed` | Unit & API integration suites verified |
| **Phase 11** | Production Deployment (Vercel, Render, Atlas) | `Completed` | `vercel.json`, `README.md`, and `DEPLOYMENT_GUIDE.md` ready |

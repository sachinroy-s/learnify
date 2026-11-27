# Learnify — Project Overview

## 1. Executive Summary
**Learnify** is a production-oriented MERN stack online learning marketplace inspired by Udemy, connecting **Students**, **Instructors**, and **Administrators**. It provides a public course marketplace, a distraction-free video learning experience with progress tracking and certificates, an instructor course builder with earnings/analytics, and an admin governance console.

## 2. Core Roles & Experiences
1. **Public (Unauthenticated):** Browse marketplace, search/filter courses, view course details & free preview lessons, view instructor profiles, read legal/about pages, register/login/reset password.
2. **Student:** Enroll in free courses, purchase paid courses via Razorpay, watch protected video lessons with resume-from-position, mark lessons complete, track progress, download resources, manage wishlist, submit course reviews, earn completion certificates, and receive notifications.
3. **Instructor:** Apply for instructor status (approved by Admin), create/edit draft courses, organize sections & lessons (with drag/reorder), upload thumbnails/videos/resources to Cloudinary, mark preview lessons, submit courses for review, view enrolled students, and track course analytics & earnings.
4. **Administrator:** Approve/reject instructor applications, moderate courses (approve, reject with reason, suspend), manage users (suspend/activate), manage categories, monitor enrollments & payments, view platform revenue analytics, manage notifications, and inspect `AuditLog` records.

## 3. Technology Stack
| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js, Vite, JavaScript (ES6+), Tailwind CSS, shadcn/ui, Framer Motion, React Router DOM, Axios, TanStack Query, React Hook Form, Zod |
| **Backend** | Node.js, Express.js (ES6+ / modular monolith), MongoDB, Mongoose, JWT (HTTP-only secure cookies), bcrypt, Zod |
| **External Services** | Cloudinary (images, protected videos, downloadable resources), Razorpay (orders, signature verification, webhooks), Transactional Email Provider (Nodemailer / Resend / SMTP) |
| **Testing** | Vitest, Supertest, Playwright |
| **Docs & Deployment** | Swagger / OpenAPI, Vercel (Frontend), Render (Backend), MongoDB Atlas (Database) |

## 4. Impeccable MCP Note
During initial environment verification, `impeccable@4.11.1` was confirmed to be an Agent Skills and CLI anti-pattern detection package (`npx impeccable`) rather than an MCP server. Accordingly, no fabricated MCP tools are used; UI/UX standards are codified directly in `docs/UI_UX_GUIDELINES.md` and can optionally be audited with `npx impeccable detect` once the frontend is built.

## 5. Documentation Index
- [REQUIREMENTS.md](./REQUIREMENTS.md) — Functional/non-functional requirements, gaps, risks, and improvements
- [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) — High-level architecture, backend/frontend structure, request lifecycle
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — 14 Mongoose models, indexes, and relationships
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) — `/api/v1` endpoints, response envelope, and Swagger plan
- [AUTHENTICATION_FLOW.md](./AUTHENTICATION_FLOW.md) — JWT cookies, RBAC, email verification, password reset, security
- [PAYMENT_FLOW.md](./PAYMENT_FLOW.md) — Razorpay order creation, signature verification, webhooks, idempotency
- [UI_UX_GUIDELINES.md](./UI_UX_GUIDELINES.md) — Design tokens, typography, components, layouts, accessibility
- [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md) — Phase-by-phase plan and live task tracker
- [TESTING_STRATEGY.md](./TESTING_STRATEGY.md) — Vitest, Supertest, Playwright, and security verification
- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) — Vercel, Render, MongoDB Atlas, Cloudinary, Razorpay setup
- [ARCHITECTURE_DECISIONS.md](./ARCHITECTURE_DECISIONS.md) — Key ADRs and trade-offs

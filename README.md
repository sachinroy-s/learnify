# Learnify — MERN Stack Online Learning Marketplace

Learnify is a full-stack online learning marketplace inspired by Udemy, built with **React + Vite + Tailwind CSS + TanStack Query** on the frontend and **Node.js + Express + MongoDB (Mongoose)** on the backend.

## Features
- **Public Marketplace:** Home, Explore/Search with multi-criteria filters & sorting, Categories, Course Details with Curriculum & Free Preview modal, Instructor Public Profiles, About, Contact, and Legal pages.
- **Authentication & Security:** JWT dual-token auth in HTTP-only cookies, refresh token rotation, bcrypt password hashing, email verification, password reset, Zod validation, Helmet, CORS, rate limiting, and NoSQL sanitization.
- **Student Learning Hub:** Free & Razorpay-paid enrollment, My Learning dashboard, theater Video Player with resume-from-position, lesson completion tracking, downloadable resources, Wishlist, Reviews, Notifications, and auto-issued Certificates.
- **Instructor Studio:** Instructor onboarding application, Course Builder (sections, lessons, reordering, Cloudinary signed uploads, submit-for-review), and earnings/enrollment stats.
- **Admin Governance Console:** Platform KPIs, user suspension/activation, instructor application approvals, course moderation, category management, payment monitoring, and immutable `AuditLog` tracking.

## Local Development

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env
npm install
npm run dev
```
API Swagger docs are available at `http://localhost:5000/api-docs`.

### 2. Frontend (`client/`)
```bash
cd client
cp .env.example .env
npm install
npm run dev
```

### 3. Running Tests & Builds
```bash
# Backend Vitest + Supertest suite
cd server && npm test

# Frontend production build
cd client && npm run build
```

## Documentation
Complete architecture, database schema, API contracts, payment/auth flows, testing strategy, and deployment guides are maintained in [`docs/`](./docs/PROJECT_OVERVIEW.md).

# Learnify

Learnify is a full-stack MERN online learning platform where students can discover free curated YouTube courses and interactive demo courses, enroll or complete test-mode checkout, watch lessons, track progress, and earn completion certificates, while teachers build courses and admins moderate content.

> **Disclaimer:** Some courses are curated from free YouTube content with full credit to the original creators. Paid courses are demo courses and no real money is charged.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router v7, TanStack Query, React Hook Form + Zod, Axios, Sonner, Lucide Icons
- **Backend:** Node.js, Express, MongoDB + Mongoose, JWT (HTTP-only cookies), Zod validation, Cloudinary (optional), Razorpay (optional, defaults to `mock` provider)
- **Testing:** Vitest, Supertest

---

## Roles & Course Flow

### User Roles
- **Student (`student`):** Browse and search courses, enroll in free courses, complete test-mode checkout for paid demo courses, watch lessons (uploaded or YouTube embeds), track progress, submit reviews, manage wishlist, and view completion certificates.
- **Teacher (`teacher`):** Create courses, organize sections and lessons (uploaded videos or YouTube URLs/playlists), submit courses for review, and view enrolled student counts and per-course earnings.
- **Admin (`admin`):** Review and moderate courses (approve, reject with reason, unpublish), manage users (activate/suspend, update roles), manage categories, moderate reviews, and monitor platform stats and audit logs.

### Course Workflow
`draft` → `pending` (submitted by teacher) → `published` (approved by admin) or `rejected` (with `rejectionReason`, editable by teacher to resubmit). Published courses can also be `unpublished` by an admin.

---

## Folder Structure

```text
project - learnify/
├── client/                  # React + Vite frontend
│   ├── public/              # Static assets (e.g. course-placeholder.svg)
│   └── src/
│       ├── components/      # Reusable UI, layout, and course components
│       ├── features/        # AuthContext
│       ├── pages/           # public/, auth/, student/, instructor/, admin/
│       ├── routes/          # AppRoutes, ProtectedRoute, RoleRoute, GuestRoute
│       └── services/        # Axios API clients
└── server/                  # Express + MongoDB backend
    ├── src/
    │   ├── config/          # env.js, db.js, razorpay.js, swagger.js
    │   ├── middleware/      # auth, role, rateLimit, error, validate
    │   ├── modules/         # auth, users, courses, sections, lessons, enrollments, payments, progress, certificates, categories, reviews, admin, instructors, notifications, wishlist, media
    │   ├── routes/          # v1.routes.js, stats.routes.js
    │   ├── scripts/         # seed.js, seedCourses.js, seedDemoActivity.js, listCourses.js, archiveLegacyCourses.js, backfillCourseFlags.js
    │   ├── seed/            # youtubeFreeCourses.json
    │   ├── services/        # youtubeService.js
    │   └── utils/           # pricing.js, apiResponse.js, seedDevAccounts.js
    └── tests/               # Vitest + Supertest suite
```

---

## Setup & Installation

### 1. Install dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure environment variables
Copy `server/.env.example` to `server/.env` and fill in your values (do not commit `.env` files):

- `NODE_ENV` (`development`)
- `PORT` (`5000`)
- `MONGO_URI` (`mongodb://127.0.0.1:27017/learnify`)
- `CLIENT_URL` (`http://localhost:5173`)
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`
- `PAYMENT_PROVIDER` (`mock` by default; `razorpay` when configured)
- `YOUTUBE_API_KEY` (optional; required only when importing real YouTube playlists/videos)
- `CLOUDINARY_*`, `RAZORPAY_*`, `SMTP_*`, `EMAIL_FROM` (optional)
- `DEV_ADMIN_EMAIL`, `DEV_ADMIN_PASSWORD`, `DEV_TEACHER_EMAIL`, `DEV_TEACHER_PASSWORD`, `DEV_STUDENT_EMAIL`, `DEV_STUDENT_PASSWORD` (dev seeding only)

### 3. Seed accounts & courses
Run from `server/`:
```bash
# Seed default Student, Teacher, Admin accounts and base categories
npm run seed

# Seed the 7 built-in paid demo courses (and any configured YouTube free courses in src/seed/youtubeFreeCourses.json)
npm run seed:courses

# Optional: seed mock enrollments & payments for the demo student so dashboards show sample activity
npm run seed:demo-activity

# List all courses in the database (read-only)
npm run list:courses

# Preview legacy courses with no status (dry-run by default; pass --apply to set status="unpublished")
node src/scripts/archiveLegacyCourses.js
node src/scripts/archiveLegacyCourses.js --apply
```

### 4. Start development servers
```bash
# Terminal 1 (backend on http://localhost:5000)
cd server && npm run dev

# Terminal 2 (frontend on http://localhost:5173)
cd client && npm run dev
```

---

## Demo Accounts & Payments
- **Demo Accounts:** Seeded by `npm run seed`, with emails and passwords stored in `server/.env` (never shown on the login page or included in the frontend bundle). On `/login`, select **Student**, **Teacher**, or **Admin** and enter the email and password.
- **Demo Payments:** `PAYMENT_PROVIDER=mock` is enabled by default. Paid demo courses use `/checkout/:courseId` (**Demo payments only, no real money**). When Razorpay test mode is enabled (`PAYMENT_PROVIDER=razorpay`), orders use `POST /api/v1/payments/razorpay/order`, `POST /api/v1/payments/razorpay/verify`, and webhook events at `/api/v1/payments/webhook`.

## Built-In Courses (`npm run seed:courses`)
- **5 Free Curated YouTube Courses** (with full credit to the original YouTube creators):
  1. HTML & CSS (`yt-html-css`)
  2. JavaScript Basics (`yt-javascript-basics`)
  3. Python for Beginners (AI-focused) (`yt-python-basics`)
  4. SQL Basics (`yt-sql-basics`)
  5. Figma Basics (`yt-figma-basics`)
- **7 Paid Demo Courses** (`isDemo: true`, placeholder video lessons):
  1. MERN Stack (₹999)
  2. React Mastery (₹799)
  3. Spring Boot for Beginners (₹1,199)
  4. Machine Learning (₹1,499)
  5. Data Analysis with Pandas (₹699)
  6. Design Systems (₹899)
  7. UX Research (₹499)

---

## Key Features
- Role-based access control (`student`, `teacher`, `admin`) enforced on backend routes and frontend route guards.
- Public Home page with live platform stats (`GET /api/v1/stats/public`), Popular Categories, Trending Courses, How It Works, and Explore/Search filtering by `effectivePrice` (All / Free / Paid), category, difficulty, rating, and sort order.
- YouTube course importer (`POST /api/v1/courses/instructor/import-youtube`) with playlist & chapter parsing and `youtube-nocookie.com` embedded playback.
- Protected lesson playback (`/api/v1/lessons/:lessonId/play`), progress tracking (a lesson completes when the video reaches the end; the student may skip ahead), notes, reviews (unlocked at 25% completion), and certificates (issued at 100%).
- Server-generated Certificate PDFs (`GET /api/v1/certificates/:id/download`) with QR verification (`/verify/:certificateNumber`) and Demo Payment Receipt PDFs (`GET /api/v1/payments/:id/receipt`, clearly marked as demo/test receipts and not tax invoices).
- Admin moderation console (courses, users, categories, reviews, instructor applications, audit logs) and Teacher studio with per-course earnings aggregation.

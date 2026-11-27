# Learnify — System Architecture

## 1. Architectural Style
Learnify uses a **Modular Monolith** backend (Express.js + Mongoose) paired with a **Feature-Based SPA** frontend (React + Vite + TanStack Query).

```
[ React + Vite SPA (Vercel) ]
        |  HTTPS + HTTP-only Cookies (JSON / REST /api/v1)
        v
[ Express.js Modular Monolith (Render) ]
   |-- Middleware: Helmet, CORS, RateLimit, CookieParser, Zod, Auth/RBAC, ErrorHandler
   |-- Modules: auth, users, instructors, courses, sections, lessons, enrollments,
   |            payments, progress, reviews, wishlist, categories, notifications,
   |            certificates, admin
   |-- Services (Business Logic) -> Mongoose Models
        |
        +---> [ MongoDB Atlas ] (Primary Data Store)
        +---> [ Cloudinary ]    (Signed Uploads & Authenticated Video Delivery)
        +---> [ Razorpay ]      (Orders, Signature Verification, Webhooks)
        +---> [ Email Service ] (Verification, Reset, Enrollment, Approvals)
```

## 2. Backend Structure (`server/`)
```
server/
  src/
    config/
      env.js              # Zod-validated environment variables
      db.js               # MongoDB connection with retry & graceful shutdown
      cloudinary.js       # Cloudinary SDK & signed upload/delivery helpers
      razorpay.js         # Razorpay SDK instance
      swagger.js          # OpenAPI 3.0 specification setup
    middleware/
      auth.middleware.js  # verifyJWT, optionalAuth, requireRole(...roles)
      error.middleware.js # AppError class & centralized error formatter
      validate.middleware.js # Zod schema validation (body, query, params)
      rateLimit.middleware.js
    modules/
      auth/               # register, login, logout, refresh, verify-email, forgot/reset
      users/              # profile, avatar, account status
      instructors/        # application submit, instructor dashboard, earnings, analytics
      courses/            # public catalog, search/filter, CRUD, submit/publish workflow
      sections/           # create, update, delete, reorder
      lessons/            # create, update, delete, reorder, signed playback URL
      enrollments/        # free enroll, my-learning, enrollment checks
      payments/           # create order, verify signature, webhook handler, history
      progress/           # lesson completion, resume position, course percentage
      reviews/            # create/update/delete review, rating aggregation
      wishlist/           # toggle & list wishlist
      categories/         # CRUD (admin) & public list
      notifications/      # list, mark read, admin broadcast
      certificates/       # issue on 100% completion, fetch, public verify
      admin/              # dashboard stats, user/instructor/course moderation, audit logs
    utils/
      apiResponse.js      # Consistent { success, message, data, meta } envelope
      asyncHandler.js     # Async route wrapper
      pagination.js       # Standard page/limit/sort parser
      email.js            # Transactional email templates & sender
    routes/
      v1.routes.js        # Mounts all /api/v1/* module routers
    app.js                # Express app configuration
    server.js             # Entry point & graceful shutdown
```

### Layering Rules
- **Routes:** Define endpoints, attach `auth` / `requireRole` / `validate` middleware, delegate to controllers.
- **Controllers:** Extract validated `req` data, call services, return `ApiResponse`. Zero business logic.
- **Services:** Own all business rules, ownership checks, MongoDB queries/aggregations, Razorpay/Cloudinary calls, and `AuditLog` writes.
- **Validators:** Zod schemas for request `body`, `query`, and `params`.

## 3. Frontend Structure (`client/`)
```
client/
  src/
    assets/
    components/
      common/             # EmptyState, LoadingSkeleton, ConfirmDialog, Pagination, Logo
      ui/                 # shadcn/ui primitives (Button, Input, Dialog, Table, Badge, etc.)
      layout/             # PublicLayout, StudentLayout, InstructorLayout, AdminLayout
      courses/            # CourseCard, CourseGrid, FilterSidebar, CurriculumAccordion
      forms/              # Controlled RHF + Zod form wrappers
      dashboards/         # StatCard, RevenueChart, DataTable
    pages/
      public/             # Home, Explore, Categories, Search, CourseDetails, InstructorProfile, About, Contact, Legal
      auth/               # Login, Register, ForgotPassword, ResetPassword, VerifyEmail
      student/            # Dashboard, MyLearning, VideoPlayer, Wishlist, Certificates, Profile, Notifications
      instructor/         # Dashboard, Courses, CourseBuilder, Students, Earnings, ApplyInstructor
      admin/              # Overview, Users, InstructorApps, Courses, Categories, Payments, AuditLogs
    features/
      auth/               # AuthContext, useAuth, auth hooks
      courses/            # TanStack Query hooks for catalog & course builder
      enrollment/
      learning/           # Video player state & debounced progress sync
      payments/           # Razorpay checkout script loader & payment flow
      reviews/
    hooks/                # useDebounce, useMediaQuery
    services/
      apiClient.js        # Axios instance (withCredentials: true, 401 refresh interceptor)
      *.service.js        # Typed API call modules per domain
    routes/
      AppRoutes.jsx       # Route definitions + ProtectedRoute & RoleRoute
    utils/
    constants/
    styles/
      index.css           # Tailwind + CSS custom properties (design tokens)
    App.jsx
    main.jsx
```

## 4. Cross-Cutting Concerns
- **Consistent API Envelope:** `{ success: true, message, data, meta? }` and `{ success: false, message, errors?, code? }`.
- **Server State:** Managed exclusively via TanStack Query with structured query keys (`['courses', filters]`, `['course', slug]`, `['learning', courseId]`).
- **Protected Media:** Course thumbnails use public optimized Cloudinary URLs; paid lesson videos and downloadable resources use Cloudinary `authenticated` delivery with short-lived signed URLs issued only after enrollment verification.

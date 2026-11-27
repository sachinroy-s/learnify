# Learnify — API Documentation (`/api/v1`)

All endpoints are prefixed with `/api/v1` and documented with Swagger/OpenAPI at `/api-docs`.

## 1. Standard Response Envelope
```json
// Success
{
  "success": true,
  "message": "Courses fetched successfully",
  "data": { ... },
  "meta": { "page": 1, "limit": 12, "total": 48, "totalPages": 4 }
}

// Error
{
  "success": false,
  "message": "Validation failed",
  "code": "VALIDATION_ERROR",
  "errors": [{ "field": "email", "message": "Invalid email address" }]
}
```

## 2. Module Endpoints

### Auth (`/api/v1/auth`)
- `POST /register` — Public. Creates `student` account, sends email verification token.
- `POST /login` — Public. Verifies credentials, sets `accessToken` & `refreshToken` HTTP-only cookies.
- `POST /logout` — Auth. Clears cookies & revokes refresh token hash.
- `POST /refresh` — Public (uses `refreshToken` cookie). Rotates tokens.
- `GET /me` — Auth. Returns current authenticated user profile.
- `POST /verify-email` — Public. Verifies email token.
- `POST /forgot-password` — Public. Sends password reset email.
- `POST /reset-password` — Public. Resets password with valid token.

### Users (`/api/v1/users`)
- `PATCH /profile` — Auth. Update name, headline, bio, socialLinks.
- `PATCH /avatar` — Auth. Update avatar metadata (or signed Cloudinary upload).
- `GET /instructors/:id` — Public. Instructor public profile + published courses + stats.

### Categories (`/api/v1/categories`)
- `GET /` — Public. List active categories.
- `POST /` — Admin. Create category.
- `PATCH /:id` — Admin. Update category.
- `DELETE /:id` — Admin. Deactivate/delete category (blocked if courses exist).

### Courses (`/api/v1/courses`)
- `GET /` — Public. Search, filter (`category`, `price`, `rating`, `difficulty`), sort (`popular`, `rating`, `newest`, `price_asc`, `price_desc`), paginate.
- `GET /featured` — Public. Featured & trending courses.
- `GET /:slug` — Public. Full course details + curriculum outline (hides paid video URLs).
- `POST /` — Instructor. Create draft course.
- `GET /instructor/my-courses` — Instructor. List own courses across all statuses.
- `GET /instructor/:courseId` — Instructor (owner). Full course + sections/lessons for editing.
- `PATCH /:courseId` — Instructor (owner). Update draft/course details.
- `DELETE /:courseId` — Instructor (owner). Delete draft course (blocked if enrolled).
- `POST /:courseId/submit` — Instructor (owner). Submit course (`draft`/`rejected` -> `pending_review`).

### Sections & Lessons (`/api/v1/courses/:courseId/sections`, `/api/v1/lessons`)
- `POST /courses/:courseId/sections` — Instructor (owner). Add section.
- `PATCH /sections/:sectionId` — Instructor (owner). Update section.
- `DELETE /sections/:sectionId` — Instructor (owner). Delete section & its lessons.
- `PATCH /courses/:courseId/sections/reorder` — Instructor (owner). Reorder sections.
- `POST /sections/:sectionId/lessons` — Instructor (owner). Add lesson.
- `PATCH /lessons/:lessonId` — Instructor (owner). Update lesson.
- `DELETE /lessons/:lessonId` — Instructor (owner). Delete lesson.
- `PATCH /sections/:sectionId/lessons/reorder` — Instructor (owner). Reorder lessons.
- `GET /lessons/:lessonId/play` — Auth (enrolled) or Public (if `isPreview: true`). Returns short-lived signed Cloudinary video URL & resource URLs.

### Media (`/api/v1/media`)
- `POST /upload-signature` — Auth (Instructor/Student). Generates signed Cloudinary upload params (restricted by folder, file type, max size).
- `DELETE /asset` — Auth (owner). Deletes unused Cloudinary asset.

### Enrollments & Progress (`/api/v1/enrollments`, `/api/v1/progress`)
- `POST /enrollments/free` — Student/Auth. Enrolls directly if `course.price === 0` & `status === 'published'`.
- `GET /enrollments/my-learning` — Auth. Returns enrolled courses with `Progress`.
- `GET /enrollments/check/:courseId` — Auth. Returns enrollment status.
- `GET /progress/:courseId` — Auth (enrolled). Returns `Progress` document.
- `PATCH /progress/:courseId/position` — Auth (enrolled). Updates `lastAccessedLesson` & `lastWatchedPosition`.
- `POST /progress/:courseId/complete-lesson` — Auth (enrolled). Toggles/marks lesson complete, recalculates `completionPercentage`, auto-issues `Certificate` at 100%.

### Payments (`/api/v1/payments`)
- `POST /create-order` — Auth. Validates course & backend price, creates Razorpay order + `Payment` (`created`).
- `POST /verify` — Auth. Verifies HMAC-SHA256 signature, marks `Payment` `paid`, creates `Enrollment` idempotently.
- `POST /webhook` — Razorpay Webhook (raw body signature verification). Handles `payment.captured` & `payment.failed`.
- `GET /my-payments` — Auth. Student payment history.

### Reviews, Wishlist, Notifications, Certificates
- `GET /courses/:courseId/reviews` — Public. Paginated reviews.
- `POST /courses/:courseId/reviews` — Auth (enrolled). Create/update review & recalculate course rating.
- `DELETE /reviews/:reviewId` — Auth (owner or Admin).
- `GET /wishlist`, `POST /wishlist/:courseId`, `DELETE /wishlist/:courseId` — Auth.
- `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` — Auth.
- `GET /certificates/my`, `GET /certificates/verify/:certificateNumber` — Auth / Public verify.

### Instructor Onboarding & Analytics (`/api/v1/instructors`)
- `POST /apply` — Auth (student). Submit `InstructorApplication`.
- `GET /application-status` — Auth. Check own application.
- `GET /dashboard` — Instructor. Overview KPIs, recent enrollments, earnings.
- `GET /students` — Instructor. Enrolled students across instructor's courses.

### Admin (`/api/v1/admin`)
- `GET /stats` — Admin. Platform KPIs & revenue analytics.
- `GET /users`, `PATCH /users/:id/status` — Admin. List & suspend/activate users.
- `GET /instructor-applications`, `PATCH /instructor-applications/:id/review` — Admin. Approve/reject.
- `GET /courses`, `PATCH /courses/:id/moderate` — Admin. Approve, reject (with reason), or suspend.
- `GET /enrollments`, `GET /payments` — Admin. Monitoring.
- `POST /notifications/broadcast` — Admin. System notifications.
- `GET /audit-logs` — Admin. Paginated audit trail.

# Learnify — Requirements, Gaps, Risks & Recommendations

## 1. Functional Requirements Summary
- **Public Website (14 pages):** Home, Explore Courses, Categories, Search Results, Course Details, Instructor Public Profile, About, Contact, Login, Register, Forgot Password, Reset Password, Terms & Conditions, Privacy Policy.
- **Student Module:** Profile & avatar management, enrollment (free & paid), wishlist, My Learning dashboard, video player with curriculum sidebar, resume position, mark complete, resource downloads, course reviews, certificates, notifications, learning history.
- **Instructor Module:** Instructor onboarding application, draft/edit/submit course workflow, multi-section & multi-lesson builder with reordering, Cloudinary media uploads, preview lesson toggles, student list, course analytics, earnings summary.
- **Admin Module:** Platform KPIs, student/instructor management, instructor application approval/rejection, course moderation (approve/reject with reason/suspend), category CRUD, enrollment & payment monitoring, revenue analytics, notification dispatch, audit logs.

## 2. Identified Missing Requirements (Gaps)
The initial specification leaves several production-critical behaviors undefined. The following are added to the design:
1. **Token Refresh / Session Expiry Strategy:** Access tokens in HTTP-only cookies need a defined TTL (e.g., 15m access + 7d refresh token with rotation, or 7d sliding/short-lived access) and a `/auth/me` bootstrap endpoint.
2. **Course Pricing & Currency Rules:** Razorpay operates in paise (`INR * 100`). Free courses (`price === 0`) must bypass Razorpay and enroll directly via a dedicated free-enrollment path. Discounted price validation must enforce `0 <= discountPrice < price`.
3. **Course Editing After Publication:** Define whether instructors can edit a `Published` course directly or if critical edits (price, major curriculum changes) require re-review, and ensure enrolled students never lose access if a course is later `Suspended` or `Draft`.
4. **Lesson Deletion & Progress Consistency:** Deleting a lesson must clean up orphaned `completedLessons` references or recalculate `completionPercentage` on active `Progress` records.
5. **Certificate Eligibility & Verification:** Certificates need a unique verification code (`certificateNumber`), issuance timestamp, and public/student verification endpoint so certificates are authentic and non-forgeable.
6. **Instructor Payout / Earnings Model:** Clarify platform commission split (e.g., 70% instructor / 30% platform, stored on `Payment` at transaction time as `platformFee` and `instructorEarnings`) so historical earnings remain accurate if commission rates change later.
7. **Slug Collisions & Soft Deletes:** Course and Category slugs must handle title collisions (e.g., appending short unique suffix) and prevent hard-deleting courses that have active enrollments or payments.
8. **Email Provider Fallback in Dev:** Local development needs a safe email transport (e.g., Ethereal / Mailtrap / console logger in `NODE_ENV=development`) so auth flows work without external credentials.

## 3. Technical Risks & Architectural Challenges
| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| **Exposed Paid Video URLs** | Non-enrolled users could share or download paid videos directly from Cloudinary URLs. | Upload paid course videos with Cloudinary `authenticated` / `private` delivery type; generate short-lived signed URLs on the backend only after verifying `Enrollment` (or `lesson.isPreview === true`). |
| **Razorpay Race Condition (Client Verify vs Webhook)** | Duplicate `Enrollment` or `Payment` records if both client callback and webhook fire concurrently. | Enforce unique index on `(student, course)` in `Enrollment` and `providerOrderId` in `Payment`; wrap confirmation in an idempotent service/transaction. |
| **Frontend-Trusted Prices or Roles** | Attackers could tamper with course price or `role` in request payloads. | Compute order amount strictly from MongoDB `Course` document on the server; hardcode `role: 'student'` on public registration; enforce RBAC middleware on every protected route. |
| **Large Video Upload Timeouts on Render** | Proxying 500MB+ videos through Express can hit request timeouts or memory limits. | Use backend-signed Cloudinary direct upload signatures: client uploads directly to Cloudinary, then sends verified metadata (`publicId`, `duration`, `format`) to Express. |
| **Stale `averageRating` on Courses** | Concurrent reviews could cause inaccurate course ratings. | Recompute `averageRating` and `totalReviews` via MongoDB aggregation pipeline inside the review create/update/delete service. |
| **Cross-Origin Cookie Issues (Vercel + Render)** | `HTTP-only` cookies may be blocked across different domains if `SameSite` / `CORS` are misconfigured. | Configure `sameSite: 'none'`, `secure: true` in production (`NODE_ENV === 'production'`), `credentials: true` in CORS with explicit `CLIENT_URL`, and `app.set('trust proxy', 1)` on Render. |

## 4. Recommended Feature Improvements
- **Direct-to-Cloudinary Signed Uploads** for instructor videos & thumbnails (faster, zero Express memory bloat).
- **Idempotent Enrollment & Payment State Machine** (`created` -> `paid` / `failed` / `refunded`).
- **Debounced Video Progress Sync** (every 10–15s + on pause/ended) to avoid flooding MongoDB with writes.
- **Course Curriculum Duration Auto-Calculation** (aggregate lesson durations into course total duration).
- **Instructor Public Profile** showing bio, expertise, social links, published courses, total students, and average rating.
- **Contact Form Persistence / Email Dispatch** so the Contact page is 100% functional, not a dead form.

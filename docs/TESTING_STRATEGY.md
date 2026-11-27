# Learnify — Testing & Quality Assurance Strategy

## 1. Testing Pyramid
1. **Unit Tests (Vitest):**
   - Backend: Zod validators, price/discount calculation, HMAC signature helper, pagination parser, rating aggregation math.
   - Frontend: Utility formatters (currency INR, duration), custom hooks, form validation schemas.
2. **API Integration Tests (Vitest + Supertest + MongoDB Memory Server / Test DB):**
   - Auth: Register (forces `student` role), login, cookie flags, refresh rotation, logout, invalid credentials, suspended user block, password reset.
   - RBAC & Ownership: Student blocked from admin/instructor routes (`403`); Instructor A blocked from modifying Instructor B's course (`403`).
   - Courses & Enrollment: Draft/pending courses hidden from public catalog; duplicate enrollment rejected; free vs paid enrollment enforcement.
   - Protected Media: Non-enrolled student blocked from `GET /lessons/:id/play` (`403`) unless `isPreview: true`.
   - Payments: Razorpay signature verification (valid vs tampered signature), idempotent webhook replay, backend price enforcement.
   - Reviews: Non-enrolled user blocked; duplicate review blocked; course `averageRating` recalculated accurately.
3. **End-to-End Tests (Playwright):**
   - Public browse -> search -> filter -> course details -> preview lesson.
   - Student register -> login -> enroll free course -> watch lesson -> mark complete -> earn certificate.
   - Instructor apply -> Admin approve -> Instructor create course + section + lesson -> submit -> Admin approve -> Course appears in marketplace.
   - Responsive viewport checks (Desktop `1280x800`, Tablet `768x1024`, Mobile `375x812`).

## 2. Quality Gates Before Milestone Completion
- Zero unhandled Express errors or React console errors.
- All protected routes verified with both authorized and unauthorized roles.
- MongoDB state verified after mutations (no orphaned sections/lessons or duplicate records).

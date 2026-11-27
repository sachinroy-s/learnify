# Learnify — Authentication, Authorization & Security Architecture

## 1. Authentication Flow (JWT + HTTP-Only Cookies)
Learnify uses dual-token JWT authentication stored exclusively in **HTTP-only cookies** (never `localStorage` or `sessionStorage`, preventing XSS token theft).

1. **Registration (`POST /api/v1/auth/register`):**
   - Validates `name`, `email`, `password` via Zod.
   - **Hardcodes `role: 'student'`** (never accepts `role` from client body).
   - Hashes password with `bcrypt` (salt rounds: 12).
   - Generates a cryptographically random `emailVerificationToken`, stores its SHA-256 hash + 24h expiry, and sends verification email.
2. **Login (`POST /api/v1/auth/login`):**
   - Verifies email, `accountStatus === 'active'`, and `bcrypt.compare(password, user.passwordHash)`.
   - Issues:
     - `accessToken` cookie (`httpOnly: true`, `secure: isProd`, `sameSite: isProd ? 'none' : 'lax'`, TTL: `15m`).
     - `refreshToken` cookie (`httpOnly: true`, `secure: isProd`, `sameSite: isProd ? 'none' : 'lax'`, `path: '/api/v1/auth/refresh'`, TTL: `7d`).
   - Stores SHA-256 hash of `refreshToken` on `User.refreshTokenHash` to support server-side revocation.
3. **Token Refresh (`POST /api/v1/auth/refresh`):**
   - Verifies `refreshToken` against `User.refreshTokenHash`, rotates both tokens, and updates the stored hash.
4. **Logout (`POST /api/v1/auth/logout`):**
   - Clears both cookies and sets `User.refreshTokenHash = null`.
5. **Password Reset:**
   - `POST /forgot-password` generates a 15-minute single-use random token (stored hashed) and emails the reset link. Always returns `200 OK` to prevent email enumeration.
   - `POST /reset-password` verifies token hash & expiry, updates `passwordHash`, and invalidates `refreshTokenHash`.

## 2. Authorization & RBAC Middleware
- `verifyJWT`: Extracts `accessToken` cookie, verifies signature, loads user (`id, role, accountStatus`), rejects if missing/expired/suspended (`401` / `403`).
- `optionalAuth`: Attaches `req.user` if valid cookie exists; otherwise continues anonymously (used for course detail preview checks).
- `requireRole(...allowedRoles)`: Checks `allowedRoles.includes(req.user.role)`, returning `403 Forbidden` otherwise.
- **Resource Ownership Middleware / Service Checks:**
  - Instructors can only edit/delete/submit courses where `course.instructor.equals(req.user._id)`.
  - Students can only access protected lessons/resources/progress when an active `Enrollment` exists for `(req.user._id, courseId)`.

## 3. Hardened Security Controls
- **Helmet:** Sets `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, HSTS.
- **CORS:** Strict origin whitelist (`CLIENT_URL`) with `credentials: true`.
- **Rate Limiting:** Global API limiter (e.g., 100 req/min/IP) + strict auth limiter (10 req/15min/IP on login/register/forgot-password).
- **Request Limits & Sanitization:** `express.json({ limit: '100kb' })`, `express-mongo-sanitize` (prevents NoSQL `$gt`/`$ne` injection), Zod validation on all inputs.
- **Audit Logging:** All admin actions (`COURSE_APPROVED`, `COURSE_REJECTED`, `USER_SUSPENDED`, `INSTRUCTOR_APPROVED`) write immutable records to `AuditLog`.

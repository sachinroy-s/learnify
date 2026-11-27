# Learnify — Architecture Decision Records (ADRs)

## ADR-001: Modular Monolith Backend
- **Decision:** Build the Express backend as a single deployable modular monolith (`server/src/modules/<domain>`) with strict `routes -> controller -> service -> model` separation.
- **Rationale:** Avoids premature microservice complexity while keeping domain boundaries clean and testable.

## ADR-002: HTTP-Only Dual-Token JWT Cookies
- **Decision:** Store short-lived `accessToken` (15m) and revocable `refreshToken` (7d) in `httpOnly` cookies rather than `localStorage`.
- **Rationale:** Eliminates XSS token exfiltration while supporting instant server-side session revocation via `User.refreshTokenHash`.

## ADR-003: Separate `Section` and `Lesson` Collections
- **Decision:** Model `Section` and `Lesson` as separate MongoDB collections referencing `Course` instead of deeply nested embedded arrays inside `Course`.
- **Rationale:** Prevents hitting MongoDB's 16MB document limit, simplifies lesson-level progress/playback authorization, and makes drag-and-drop reordering atomic and clean.

## ADR-004: Direct-to-Cloudinary Signed Uploads & Authenticated Video Delivery
- **Decision:** Clients upload large videos directly to Cloudinary using backend-signed upload signatures; paid videos use `authenticated` delivery with short-lived signed playback URLs.
- **Rationale:** Avoids Render request timeouts/memory spikes and prevents unauthorized sharing of paid video URLs.

## ADR-005: Idempotent Razorpay Fulfillment
- **Decision:** Centralize payment confirmation into a single idempotent `fulfillPayment` service shared by both client `/payments/verify` and `/payments/webhook`, backed by unique indexes on `Payment.providerOrderId` and `Enrollment(student, course)`.
- **Rationale:** Prevents duplicate enrollments or missed enrollments when network drops or webhook/client callbacks race.

## ADR-006: Platform Commission Snapshot on `Payment`
- **Decision:** Store `platformFee` and `instructorEarnings` on each `Payment` record at purchase time.
- **Rationale:** Ensures historical instructor earnings remain immutable if platform commission rates change in the future.

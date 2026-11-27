# Learnify — Payment & Media Architecture

## 1. Razorpay Payment Workflow (INR)
All pricing is strictly server-controlled. Frontend never supplies the payment amount.

```
Student -> POST /api/v1/payments/create-order { courseId }
  |-- Backend verifies: course exists, status === 'published', not already enrolled
  |-- Backend computes: finalPrice = discountPrice ?? price (must be > 0; free courses use /enrollments/free)
  |-- Backend calls Razorpay Orders API: amount = finalPrice * 100 (paise), currency = 'INR'
  |-- Backend saves Payment { student, course, amount: finalPrice, providerOrderId, paymentStatus: 'created' }
  |-- Returns { orderId, amount, currency, keyId } to Frontend

Student completes Razorpay Checkout Modal
  |-- Razorpay returns { razorpay_order_id, razorpay_payment_id, razorpay_signature }

Frontend -> POST /api/v1/payments/verify { razorpay_order_id, razorpay_payment_id, razorpay_signature }
  |-- Backend verifies HMAC-SHA256(order_id + "|" + payment_id, RAZORPAY_KEY_SECRET) === razorpay_signature
  |-- Calls idempotent fulfillPayment(orderId, paymentId, signature)
```

### Idempotent Fulfillment & Webhook Handling
Both `POST /payments/verify` and `POST /payments/webhook` (`payment.captured`) call the same idempotent `fulfillPayment` service:
1. Check `Payment` by `providerOrderId`. If `paymentStatus === 'paid'`, return early (no-op).
2. Update `Payment`: `paymentStatus: 'paid'`, `providerPaymentId`, `platformFee` (30%), `instructorEarnings` (70%).
3. Upsert/create `Enrollment` (`{ student, course, payment: payment._id, enrollmentStatus: 'active' }`) guarded by compound unique index `(student, course)`.
4. Initialize `Progress` document and increment `Course.totalEnrollments` (only when a new `Enrollment` was created).
5. Create `Notification` and send enrollment confirmation email.

**Webhook Security:** `POST /api/v1/payments/webhook` uses `express.raw({ type: 'application/json' })` and verifies `X-Razorpay-Signature` with `RAZORPAY_WEBHOOK_SECRET`.

---

## 2. Cloudinary Media Architecture
To prevent Render server timeouts and protect paid video content:

1. **Direct Signed Uploads:**
   - Instructor requests `POST /api/v1/media/upload-signature` with `{ assetType: 'thumbnail' | 'video' | 'resource' | 'avatar' }`.
   - Backend validates role, generates a time-limited Cloudinary signature with folder, resource type, and allowed formats/size constraints.
   - Frontend uploads directly to Cloudinary, receives `secure_url`, `public_id`, `duration` (for videos), and `bytes`, and saves metadata via Course/Lesson APIs.
2. **Access Control (Public vs Protected):**
   - **Thumbnails & Avatars:** `type: 'upload'` (public CDN URLs with `f_auto,q_auto` transformations).
   - **Paid Course Videos & Resources:** `type: 'authenticated'` (cannot be accessed via plain public URL).
   - **Playback Endpoint (`GET /api/v1/lessons/:lessonId/play`):**
     - Checks if `lesson.isPreview === true` OR `Enrollment` exists for `(req.user._id, lesson.course)`.
     - Generates a short-lived (e.g., 1-hour) signed Cloudinary delivery URL (`cloudinary.utils.private_download_url` / signed `authenticated` URL) and returns it to the player.
3. **Cleanup:** Deleting a lesson or replacing a thumbnail triggers `cloudinary.uploader.destroy(publicId)` on the backend.

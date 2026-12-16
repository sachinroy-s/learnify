# Learnify Explained Simply

## 1. What Learnify Is (In 3 Sentences)
Learnify is an online learning website built with the MERN stack (MongoDB, Express, React, and Node.js). Students can sign up, browse free YouTube-based courses and paid demo courses, enroll or check out in test mode, watch video lessons, and track their progress. Teachers can create courses and submit them for review, while admins check and publish them.

---

## 2. The Three Roles
- **Student:**
  - Can browse, search, and filter courses (free or paid, by category, level, or rating).
  - Can enroll in free courses with one click, or buy paid demo courses using test-mode checkout.
  - Can watch lessons, mark lessons as complete, track progress, save courses to a wishlist, leave reviews, and view completion certificates.
- **Teacher:**
  - Can create new courses, add sections and lessons (uploaded videos or YouTube links), and import courses from YouTube.
  - Can submit draft courses for admin review and edit courses if they are still drafts or rejected.
  - Can view their own enrolled student counts and test-mode earnings (never another teacher's numbers).
- **Admin:**
  - Can review pending courses and approve (publish) or reject them with a written reason, or unpublish live courses.
  - Can manage users (activate, suspend, or change roles), manage categories, and delete inappropriate reviews.
  - Can view platform totals (users, courses, enrollments, test revenue) and recent payments.

---

## 3. The Course Flow
1. **`draft` (Teacher):** A teacher creates a course and builds its sections and lessons. Students cannot see it yet.
2. **`pending` (Teacher -> Admin):** Once the course has at least 1 section and 1 lesson, the teacher clicks **Submit for Review**.
3. **`published` (Admin):** An admin previews the course and clicks **Approve**. Now the course appears on Home, Explore, and Categories for students.
   - *(If something is missing, the admin clicks **Reject** with a reason. The course moves to **`rejected`** so the teacher can fix it and submit again. An admin can also move a live course to **`unpublished`**.)*

---

## 4. How Free Enrollment and Mock Payment Work

### Free Course (`effectivePrice` is 0)
1. A logged-in student clicks **Enroll for free** on the course page.
2. The frontend sends `POST /api/v1/enrollments/free` with the `courseId`.
3. The backend checks that the course is published, the student is not the teacher of that course, the user is not an admin, the course really costs `0`, and the student is not already enrolled.
4. The backend creates an `Enrollment`, a `Progress` record, and a `Notification`, and adds `1` to `totalEnrollments`.
5. The student goes straight to `/learn/:courseId`.

### Paid Demo Course (`effectivePrice` > 0)
1. A logged-in student clicks **Buy now (test mode)** and goes to `/checkout/:courseId`.
2. The page shows **"Demo payments only. No real money is charged."** and a **Pay ₹X (test mode)** button.
3. Clicking Pay sends `POST /api/v1/payments/checkout`. The backend reads the price from MongoDB (never from the browser) and creates a `Payment` with `provider: "mock"` and `paymentStatus: "created"`.
4. Next, the frontend sends `POST /api/v1/payments/checkout/confirm`. The backend checks that the same student owns that payment, marks it `"paid"`, calculates the 30% platform fee and 70% teacher earnings, and creates the `Enrollment`, `Progress`, and `Notification` (doing nothing twice if clicked again).
5. The student is redirected to `/learn/:courseId`.

---

## 5. How YouTube Courses Are Imported
1. A teacher or seed script gives a YouTube video or playlist link (`youtube.com` or `youtu.be`).
2. `youtubeService.js` checks the link and calls the YouTube Data API v3 using `YOUTUBE_API_KEY` from `server/.env`.
3. For a **playlist**, each public video becomes a lesson with its duration in seconds.
4. For a **single video**, the code reads timestamps from the description. If there are at least 3 timestamps starting at `0:00`, each chapter becomes its own lesson with `startSeconds` and `endSeconds`. Otherwise, it creates 1 lesson for the whole video.
5. Learnify never downloads or re-uploads YouTube videos. It stores only the YouTube ID and plays it in a privacy-friendly `youtube-nocookie.com` iframe, while showing **"Video content by ..."** and **"Watch on YouTube"** to credit the original creator.

---

## 6. How Security Works
- **JWT Login in HTTP-only Cookies:** When you log in, the backend signs access and refresh JWT tokens and stores them in HTTP-only cookies. JavaScript in the browser cannot read those cookies, which helps protect against XSS attacks.
- **Role Checks in the Backend:** Every protected route checks the user's JWT and role (`student`, `teacher`, `admin`) on the server using `verifyJWT` and `requireRole(...)`. Hiding a button in React is never trusted on its own.
- **Price Taken From the Database:** During enrollment and checkout, the frontend only sends `courseId`. The backend reads `price` and `discountPrice` from MongoDB to compute `effectivePrice`, so nobody can tamper with the price in browser DevTools.
- **YouTube Key Only in `.env`:** `YOUTUBE_API_KEY` lives only in `server/.env` (which is gitignored). All YouTube API requests happen on the backend, so the key is never sent to the browser.
- **Role Selector With Backend Verification:** On `/login`, users select **Student**, **Teacher**, or **Admin** and enter their email and password manually (no autofilled credentials or frontend secrets). After verifying the password, the backend checks that the account's role matches the selected role and returns `403` if it does not.

---

## 7. 10 Likely Interview Questions (With Short Spoken Answers)

1. **What does your Learnify project do?**
   "Learnify is a MERN-stack learning platform with three roles: students, teachers, and admins. Students can enroll in free YouTube-curated courses or paid demo courses, watch lessons, and track progress, while teachers build courses and admins review them before publishing."
2. **How do you stop someone from changing a course price in the browser?**
   "The checkout endpoint only accepts `courseId`, never a price. The backend fetches the course from MongoDB, computes `effectivePrice` on the server, and stores that amount on the `Payment` document."
3. **How do you protect paid lesson videos from non-enrolled users?**
   "The public course details API strips out `videoUrl` and `youtubeVideoId` for all non-preview lessons. Only `/api/v1/lessons/:lessonId/play` returns playback details, and only after checking that the lesson is a free preview or the user has an active enrollment."
4. **How does your YouTube import feature work without violating copyright or filling up server storage?**
   "We use the YouTube Data API v3 to fetch metadata, durations, and description chapters, and we only store the YouTube video ID and timestamps. Videos play inside a `youtube-nocookie.com` iframe with credit links back to the original channel and YouTube video."
5. **Why did you use a `PAYMENT_PROVIDER` switch in your payment service?**
   "I put the checkout logic behind a `PAYMENT_PROVIDER` environment flag (`mock` by default, or `razorpay`). That way the controller and enrollment flow stay the same, and switching to real test-mode Razorpay only swaps the provider branch."
6. **How did you prevent duplicate enrollments or double charges on confirm?**
   "MongoDB has a compound unique index on `(student, course)` in the `Enrollment` collection, and the confirm endpoint checks if the `Payment` is already marked `paid` before fulfilling it, making double-confirms idempotent."
7. **How is authentication handled between React and Express?**
   "Express issues short-lived access and refresh JWTs in HTTP-only cookies. On the frontend, an Axios response interceptor catches `401` responses and automatically calls `/auth/refresh` before retrying the original request."
8. **How does the login role selector stay secure?**
   "Selecting Student, Teacher, or Admin on `/login` does not grant access by itself. The frontend sends the selected role with the email and password, and after verifying the password, the backend checks that the user's database role matches and returns `403` if it doesn't—without revealing whether an email exists when the password is wrong."
9. **What real bug did you hit during development and how did you fix it?**
   "Two good ones: first, MongoDB's text index defaulted `language_override` to the `language` field, which rejected courses in `'Tamil'`, so I updated the text index to use `language_override: 'textSearchLanguage'`. Second, legacy courses stored category names as strings instead of ObjectIds, which broke Mongoose `.populate('category')` on the admin page until I resolved categories safely in memory."
10. **How did you test the backend and frontend?**
    "I wrote Vitest and Supertest tests covering auth/RBAC, course ownership, `effectivePrice` filtering, mock checkout idempotency, curriculum leak checks, YouTube URL and chapter parsing, and frontend route redirects."

---

## 9. Certificates & Demo Receipts
- **Lesson Completion & Reviews:** A lesson completes when the video reaches the end (the student may skip ahead). Reviews unlock once at least 25% of the course is completed.
- **Certificates:** When a student completes 100% of a course, Learnify issues a certificate (`LRN-...`). On `/student/certificates`, students can preview the certificate in HTML, copy the public verification link, or download a landscape A4 PDF (`GET /api/v1/certificates/:id/download`) containing a QR code pointing to `/verify/:certificateNumber`. The public verify page shows only the student's name, course title, and issue date (never their email).
- **Payment Receipts:** For paid demo checkouts, students can download a portrait A4 receipt PDF (`GET /api/v1/payments/:id/receipt`) from `/student/payments`. It uses the exact `amount` stored on the `Payment` record and carries the disclaimer: *"Demo receipt. Test payment, no real money was charged. Not a tax invoice."*

---

## 8. 5 Honest Limitations & How I Would Improve Them

1. **Payments are mocked (`PAYMENT_PROVIDER=mock`):**
   - *Limitation:* No real payment gateway transaction happens right now.
   - *Improvement:* Enable Razorpay test keys in `.env` and test the live `/api/v1/payments/webhook` endpoint with Razorpay's webhook simulator.
2. **Paid demo courses use placeholder videos (`REPLACE_ME`):**
   - *Limitation:* The 7 paid demo courses show `"Video coming soon"` in the player because they don't have real hosted videos.
   - *Improvement:* Upload sample educational clips to Cloudinary (or S3 + CloudFront) and replace the `REPLACE_ME` IDs.
3. **No real teacher verification:**
   - *Limitation:* Any user can register as a teacher or be approved by an admin without identity or portfolio checks.
   - *Improvement:* Require a portfolio/LinkedIn link and sample lesson video during teacher onboarding before an admin approves them.
4. **No automated browser E2E tests:**
   - *Limitation:* Backend APIs and route guards have Vitest unit/integration tests, but full browser clicks are tested manually.
   - *Improvement:* Add Playwright end-to-end tests for guest -> login -> mock checkout -> video player -> admin moderation.
5. **YouTube videos can be deleted or disabled by their creators:**
   - *Limitation:* Since free courses embed external YouTube videos, if a creator deletes a video or turns off embedding later, the lesson stops playing.
   - *Improvement:* Add a scheduled background job that periodically checks YouTube video status via the API and alerts admins if a video becomes unavailable.

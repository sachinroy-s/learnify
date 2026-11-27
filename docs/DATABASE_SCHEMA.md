# Learnify — Database Schema & Relationships

All 14 collections use MongoDB with Mongoose (`timestamps: true` where applicable). Large media files are **never** stored in MongoDB; only Cloudinary URLs, `publicId`s, and metadata are persisted.

## 1. Entity Relationship Overview
- `User` (1) ---> (0..1) `InstructorApplication`
- `User` (1) ---> (0..N) `Course` (as `instructor`)
- `Category` (1) ---> (0..N) `Course`
- `Course` (1) ---> (0..N) `Section` ---> (0..N) `Lesson`
- `User` (1) ---> (0..N) `Enrollment` <--- (1) `Course` (linked to 0..1 `Payment`)
- `User` (1) ---> (0..N) `Progress` <--- (1) `Course`
- `User` (1) ---> (0..N) `Review` <--- (1) `Course`
- `User` (1) ---> (0..N) `Wishlist` <--- (1) `Course`
- `User` (1) ---> (0..N) `Certificate` <--- (1) `Course`
- `User` (1) ---> (0..N) `Notification`
- `User` (1) ---> (0..N) `AuditLog` (as `actor`)

## 2. Model Specifications

### 1. `User`
- `name` (String, required, trim, 2–80 chars)
- `email` (String, required, unique, lowercase, trim)
- `passwordHash` (String, required, `select: false`)
- `role` (Enum: `['student', 'instructor', 'admin']`, default `'student'`)
- `avatar`: `{ url: String, publicId: String }`
- `headline` (String, max 120), `bio` (String, max 1000), `socialLinks` (`{ website, linkedin, github }`)
- `accountStatus` (Enum: `['active', 'suspended']`, default `'active'`)
- `emailVerified` (Boolean, default `false`)
- `emailVerificationTokenHash` (String, `select: false`), `emailVerificationExpires` (Date)
- `passwordResetTokenHash` (String, `select: false`), `passwordResetExpires` (Date)
- `refreshTokenHash` (String, `select: false`)
- **Indexes:** `email` (unique), `role`, `accountStatus`

### 2. `InstructorApplication`
- `user` (ObjectId -> `User`, required, unique)
- `headline` (String, required), `bio` (String, required)
- `expertise` ([String], required)
- `experienceYears` (Number, min 0)
- `portfolioUrl` (String), `sampleVideoUrl` (String)
- `status` (Enum: `['pending', 'approved', 'rejected']`, default `'pending'`)
- `rejectionReason` (String)
- `reviewedBy` (ObjectId -> `User`), `reviewedAt` (Date)
- **Indexes:** `user` (unique), `status`

### 3. `Category`
- `name` (String, required, unique, trim)
- `slug` (String, required, unique, lowercase)
- `description` (String)
- `icon` (String)
- `isActive` (Boolean, default `true`)
- **Indexes:** `slug` (unique), `name` (unique)

### 4. `Course`
- `title` (String, required, trim, 5–150 chars)
- `slug` (String, required, unique, lowercase)
- `subtitle` (String, max 200)
- `description` (String, required)
- `thumbnail`: `{ url: String, publicId: String }`
- `instructor` (ObjectId -> `User`, required)
- `category` (ObjectId -> `Category`, required)
- `price` (Number, required, min 0)
- `discountPrice` (Number, min 0, validated `< price` when set)
- `language` (String, default `'English'`)
- `difficulty` (Enum: `['beginner', 'intermediate', 'advanced', 'all']`, default `'beginner'`)
- `learningObjectives` ([String])
- `requirements` ([String])
- `status` (Enum: `['draft', 'pending_review', 'published', 'rejected', 'suspended']`, default `'draft'`)
- `rejectionReason` (String)
- `totalDuration` (Number, seconds, default 0)
- `totalLessons` (Number, default 0)
- `averageRating` (Number, min 0, max 5, default 0)
- `totalReviews` (Number, default 0)
- `totalEnrollments` (Number, default 0)
- `isFeatured` (Boolean, default `false`)
- **Indexes:** `slug` (unique), `{ status: 1, category: 1, averageRating: -1 }`, `{ instructor: 1, status: 1 }`, text index on `(title, subtitle, description)`

### 5. `Section`
- `course` (ObjectId -> `Course`, required)
- `title` (String, required, trim)
- `description` (String)
- `order` (Number, required, min 0)
- **Indexes:** `{ course: 1, order: 1 }`

### 6. `Lesson`
- `course` (ObjectId -> `Course`, required — denormalized for fast ownership & curriculum queries)
- `section` (ObjectId -> `Section`, required)
- `title` (String, required, trim)
- `description` (String)
- `videoUrl` (String) — stored URL/reference; `videoPublicId` (String) used for signed authenticated playback
- `duration` (Number, seconds, default 0)
- `resources`: `[{ title: String, url: String, publicId: String, fileType: String, fileSize: Number }]`
- `order` (Number, required, min 0)
- `isPreview` (Boolean, default `false`)
- **Indexes:** `{ section: 1, order: 1 }`, `{ course: 1 }`

### 7. `Payment`
- `student` (ObjectId -> `User`, required)
- `course` (ObjectId -> `Course`, required)
- `amount` (Number, required, min 0 — in INR)
- `currency` (String, default `'INR'`)
- `platformFee` (Number, default 0), `instructorEarnings` (Number, default 0)
- `provider` (Enum: `['razorpay', 'free']`, default `'razorpay'`)
- `providerOrderId` (String, sparse unique)
- `providerPaymentId` (String, sparse)
- `providerSignature` (String)
- `paymentStatus` (Enum: `['created', 'paid', 'failed', 'refunded']`, default `'created'`)
- `failureReason` (String)
- **Indexes:** `{ providerOrderId: 1 }` (unique sparse), `{ student: 1, createdAt: -1 }`, `{ course: 1, paymentStatus: 1 }`

### 8. `Enrollment`
- `student` (ObjectId -> `User`, required)
- `course` (ObjectId -> `Course`, required)
- `payment` (ObjectId -> `Payment`, optional for free courses)
- `enrollmentStatus` (Enum: `['active', 'revoked']`, default `'active'`)
- `enrolledAt` (Date, default `Date.now`)
- **Indexes:** `{ student: 1, course: 1 }` (**compound unique** — prevents duplicate enrollments), `{ course: 1 }`

### 9. `Progress`
- `student` (ObjectId -> `User`, required)
- `course` (ObjectId -> `Course`, required)
- `completedLessons` ([ObjectId -> `Lesson`])
- `lastAccessedLesson` (ObjectId -> `Lesson`)
- `lastWatchedPosition` (Number, seconds, default 0)
- `completionPercentage` (Number, min 0, max 100, default 0)
- `completedAt` (Date)
- **Indexes:** `{ student: 1, course: 1 }` (**compound unique**)

### 10. `Review`
- `student` (ObjectId -> `User`, required)
- `course` (ObjectId -> `Course`, required)
- `rating` (Number, required, min 1, max 5)
- `comment` (String, trim, max 1500)
- **Indexes:** `{ student: 1, course: 1 }` (**compound unique** — one review per student per course), `{ course: 1, createdAt: -1 }`
- **Integrity:** Only enrolled students can review; `Course.averageRating` & `Course.totalReviews` are recalculated via MongoDB aggregation on every write.

### 11. `Wishlist`
- `student` (ObjectId -> `User`, required)
- `course` (ObjectId -> `Course`, required)
- **Indexes:** `{ student: 1, course: 1 }` (**compound unique**)

### 12. `Notification`
- `recipient` (ObjectId -> `User`, required)
- `type` (Enum: `['enrollment', 'course_status', 'instructor_status', 'certificate', 'system']`)
- `title` (String, required)
- `message` (String, required)
- `link` (String)
- `isRead` (Boolean, default `false`)
- **Indexes:** `{ recipient: 1, isRead: 1, createdAt: -1 }`

### 13. `Certificate`
- `student` (ObjectId -> `User`, required)
- `course` (ObjectId -> `Course`, required)
- `certificateNumber` (String, required, unique)
- `issuedAt` (Date, default `Date.now`)
- **Indexes:** `{ student: 1, course: 1 }` (**compound unique**), `certificateNumber` (unique)

### 14. `AuditLog`
- `actor` (ObjectId -> `User`, required)
- `action` (String, required — e.g., `'COURSE_APPROVED'`, `'USER_SUSPENDED'`)
- `targetType` (String, required — `'User' | 'Course' | 'InstructorApplication' | 'Category' | 'Payment'`)
- `targetId` (ObjectId)
- `metadata` (Mixed)
- `ipAddress` (String)
- **Indexes:** `{ createdAt: -1 }`, `{ actor: 1, createdAt: -1 }`, `{ targetType: 1, targetId: 1 }`

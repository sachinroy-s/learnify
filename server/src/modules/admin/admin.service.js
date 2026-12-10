import { AppError } from '../../middleware/error.middleware.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { Course } from '../courses/course.model.js';
import { Category } from '../categories/category.model.js';
import { Enrollment } from '../enrollments/enrollment.model.js';
import { InstructorApplication } from '../instructors/instructorApplication.model.js';
import { Lesson } from '../lessons/lesson.model.js';
import { Notification } from '../notifications/notification.model.js';
import { Payment } from '../payments/payment.model.js';
import { Review } from '../reviews/review.model.js';
import { recalculateCourseRating } from '../reviews/review.service.js';
import { Section } from '../sections/section.model.js';
import { User } from '../users/user.model.js';
import { withEffectivePrice } from '../../utils/pricing.js';
import { AuditLog } from './auditLog.model.js';

async function recordAudit({ actorId, action, targetType, targetId, metadata = {}, ipAddress = '' }) {
  await AuditLog.create({
    actor: actorId,
    action,
    targetType,
    targetId,
    metadata,
    ipAddress,
  });
}

export async function getAdminStats() {
  const [
    totalUsers,
    totalStudents,
    totalTeachers,
    totalCourses,
    publishedCourses,
    pendingCourses,
    pendingApplications,
    totalEnrollments,
    revenueAgg,
    recentUsers,
    recentPayments,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'teacher' }),
    Course.countDocuments(),
    Course.countDocuments({ status: 'published' }),
    Course.countDocuments({ status: { $in: ['pending', 'pending_review'] } }),
    InstructorApplication.countDocuments({ status: 'pending' }),
    Enrollment.countDocuments({ enrollmentStatus: 'active' }),
    Payment.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, totalRevenue: { $sum: '$amount' }, platformFees: { $sum: '$platformFee' } } },
    ]),
    User.find().select('name email role accountStatus isActive createdAt').sort({ createdAt: -1 }).limit(5).lean(),
    Payment.find({ paymentStatus: 'paid' })
      .populate('student', 'name email')
      .populate('course', 'title slug')
      .select('student course amount provider paymentStatus createdAt')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const revenue = revenueAgg[0] || { totalRevenue: 0, platformFees: 0 };

  return {
    stats: {
      totalUsers,
      totalStudents,
      totalInstructors: totalTeachers,
      totalTeachers,
      totalCourses,
      publishedCourses,
      pendingCourses,
      pendingApplications,
      totalEnrollments,
      totalRevenue: revenue.totalRevenue,
      platformFees: revenue.platformFees,
    },
    recentUsers,
    recentPayments,
  };
}

export async function listUsers(query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20 });
  const filter = {};
  if (query.role) filter.role = query.role;
  if (query.accountStatus) filter.accountStatus = query.accountStatus;
  if (query.q && query.q.trim()) {
    const regex = new RegExp(query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).select('-passwordHash').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  return { users, meta: buildPaginationMeta({ page, limit, total }) };
}

export async function updateUserStatus(adminId, userId, accountStatus, ipAddress) {
  if (adminId.toString() === userId.toString()) {
    throw new AppError('You cannot suspend your own admin account', 400, 'SELF_ACTION_BLOCKED');
  }
  const user = await User.findByIdAndUpdate(
    userId,
    { accountStatus, isActive: accountStatus === 'active' },
    { new: true }
  ).select('-passwordHash');
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

  await recordAudit({
    actorId: adminId,
    action: accountStatus === 'suspended' ? 'USER_SUSPENDED' : 'USER_ACTIVATED',
    targetType: 'User',
    targetId: user._id,
    metadata: { accountStatus },
    ipAddress,
  });

  return user;
}

export async function updateUserRole(adminId, userId, role, ipAddress) {
  if (adminId.toString() === userId.toString()) {
    throw new AppError('You cannot change your own admin role', 400, 'SELF_ACTION_BLOCKED');
  }
  const user = await User.findByIdAndUpdate(userId, { role }, { new: true }).select('-passwordHash');
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

  await recordAudit({
    actorId: adminId,
    action: 'USER_ROLE_CHANGED',
    targetType: 'User',
    targetId: user._id,
    metadata: { role },
    ipAddress,
  });

  return user;
}

export async function listInstructorApplications(query = {}) {
  const filter = {};
  if (query.status) filter.status = query.status;
  return InstructorApplication.find(filter)
    .populate('user', 'name email avatar')
    .sort({ createdAt: -1 })
    .lean();
}

export async function reviewInstructorApplication(adminId, appId, { status, rejectionReason = '' }, ipAddress) {
  const application = await InstructorApplication.findById(appId);
  if (!application) throw new AppError('Application not found', 404, 'APPLICATION_NOT_FOUND');

  if (status === 'rejected' && !rejectionReason.trim()) {
    throw new AppError('Rejection reason is required', 400, 'REASON_REQUIRED');
  }

  application.status = status;
  application.rejectionReason = status === 'rejected' ? rejectionReason : '';
  application.reviewedBy = adminId;
  application.reviewedAt = new Date();
  await application.save();

  if (status === 'approved') {
    await User.findByIdAndUpdate(application.user, {
      role: 'teacher',
      headline: application.headline,
      bio: application.bio,
    });
  }

  await Promise.all([
    Notification.create({
      recipient: application.user,
      type: 'instructor_status',
      title: status === 'approved' ? 'Instructor Application Approved' : 'Instructor Application Rejected',
      message:
        status === 'approved'
          ? 'Congratulations! You can now create and publish courses on Learnify.'
          : `Your instructor application was rejected: ${rejectionReason}`,
      link: status === 'approved' ? '/instructor' : '/teach',
    }),
    recordAudit({
      actorId: adminId,
      action: status === 'approved' ? 'INSTRUCTOR_APPROVED' : 'INSTRUCTOR_REJECTED',
      targetType: 'InstructorApplication',
      targetId: application._id,
      metadata: { status, rejectionReason },
      ipAddress,
    }),
  ]);

  return application;
}

export async function listAdminCourses(query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const filter = {};
  if (query.status === 'pending') {
    filter.status = { $in: ['pending', 'pending_review'] };
  } else if (query.status) {
    filter.status = query.status;
  }

  const [rawCourses, total, categories] = await Promise.all([
    Course.find(filter)
      .populate('instructor', 'name email')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Course.countDocuments(filter),
    Category.find().select('name').lean(),
  ]);

  const categoryById = new Map(categories.map((cat) => [cat._id.toString(), cat]));
  const courses = rawCourses.map((c) => {
    const rawCat = c.category;
    let resolvedCategory = null;
    if (rawCat && typeof rawCat === 'object' && rawCat.name) {
      resolvedCategory = rawCat;
    } else if (rawCat) {
      const key = rawCat.toString();
      resolvedCategory = categoryById.get(key) || { name: key };
    }
    return { ...c, category: resolvedCategory };
  });

  return { courses, meta: buildPaginationMeta({ page, limit, total }) };
}

export async function moderateCourse(adminId, courseId, { status, rejectionReason = '', isFeatured }, ipAddress) {
  const course = await Course.findById(courseId);
  if (!course) throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');

  if (status === 'rejected' && !rejectionReason.trim()) {
    throw new AppError('Rejection reason is required', 400, 'REASON_REQUIRED');
  }

  if (status) course.status = status;
  if (status === 'rejected') course.rejectionReason = rejectionReason;
  if (status === 'published') course.rejectionReason = '';
  if (isFeatured !== undefined) course.isFeatured = isFeatured;
  await course.save();

  await Promise.all([
    Notification.create({
      recipient: course.instructor,
      type: 'course_status',
      title: `Course ${status}: ${course.title}`,
      message:
        status === 'published'
          ? 'Your course is now live on the Learnify marketplace.'
          : `Course status updated to ${status}${rejectionReason ? `: ${rejectionReason}` : ''}`,
      link: `/instructor/courses/${course._id}`,
    }),
    recordAudit({
      actorId: adminId,
      action: `COURSE_${(status || 'UPDATED').toUpperCase()}`,
      targetType: 'Course',
      targetId: course._id,
      metadata: { status, rejectionReason, isFeatured },
      ipAddress,
    }),
  ]);

  return course;
}

export async function listAuditLogs(query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 30 });
  const [logs, total] = await Promise.all([
    AuditLog.find().populate('actor', 'name email role').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(),
  ]);
  return { logs, meta: buildPaginationMeta({ page, limit, total }) };
}

export async function listAdminPayments(query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20 });
  const [payments, total] = await Promise.all([
    Payment.find()
      .populate('student', 'name email')
      .populate('course', 'title')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Payment.countDocuments(),
  ]);
  return { payments, meta: buildPaginationMeta({ page, limit, total }) };
}


export async function getAdminCoursePreview(courseId) {
  const course = await Course.findById(courseId)
    .populate('instructor', 'name email headline')
    .populate('category', 'name slug')
    .lean();
  if (!course) throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');

  const [sections, lessons] = await Promise.all([
    Section.find({ course: course._id }).sort({ order: 1 }).lean(),
    Lesson.find({ course: course._id }).sort({ order: 1 }).lean(),
  ]);

  const lessonsBySection = new Map();
  for (const les of lessons) {
    const key = les.section.toString();
    if (!lessonsBySection.has(key)) lessonsBySection.set(key, []);
    lessonsBySection.get(key).push(les);
  }

  return {
    course: withEffectivePrice(course),
    curriculum: sections.map((s) => ({
      ...s,
      lessons: lessonsBySection.get(s._id.toString()) || [],
    })),
  };
}

export async function listAdminReviews(query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20 });
  const [reviews, total] = await Promise.all([
    Review.find()
      .populate('student', 'name email')
      .populate('course', 'title slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments(),
  ]);
  return { reviews, meta: buildPaginationMeta({ page, limit, total }) };
}

export async function deleteAdminReview(adminId, reviewId, ipAddress) {
  const review = await Review.findByIdAndDelete(reviewId);
  if (!review) throw new AppError('Review not found', 404, 'REVIEW_NOT_FOUND');

  await recalculateCourseRating(review.course);
  await recordAudit({
    actorId: adminId,
    action: 'REVIEW_DELETED',
    targetType: 'Review',
    targetId: review._id,
    metadata: { course: review.course, student: review.student },
    ipAddress,
  });
}

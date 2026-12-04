import { AppError } from '../../middleware/error.middleware.js';
import { Course } from '../courses/course.model.js';
import { Payment } from '../payments/payment.model.js';
import { InstructorApplication } from './instructorApplication.model.js';

export async function submitInstructorApplication(user, payload) {
  if (user.role === 'teacher' || user.role === 'admin') {
    throw new AppError('You are already an approved teacher', 400, 'ALREADY_INSTRUCTOR');
  }

  const existing = await InstructorApplication.findOne({ user: user._id });
  if (existing && existing.status === 'pending') {
    throw new AppError('You already have a pending application', 409, 'APPLICATION_PENDING');
  }

  if (existing && existing.status === 'rejected') {
    Object.assign(existing, {
      ...payload,
      status: 'pending',
      rejectionReason: '',
      reviewedBy: undefined,
      reviewedAt: undefined,
    });
    await existing.save();
    return existing;
  }

  return InstructorApplication.create({
    user: user._id,
    ...payload,
  });
}

export async function getOwnApplicationStatus(userId) {
  return InstructorApplication.findOne({ user: userId }).lean();
}

export async function getInstructorDashboardStats(instructorId) {
  const courses = await Course.find({ instructor: instructorId })
    .select('title slug status price discountPrice totalEnrollments averageRating totalReviews rejectionReason')
    .sort({ updatedAt: -1 })
    .lean();

  const courseIds = courses.map((c) => c._id);
  const earningsAgg =
    courseIds.length > 0
      ? await Payment.aggregate([
          { $match: { course: { $in: courseIds }, paymentStatus: 'paid' } },
          { $group: { _id: '$course', earnings: { $sum: '$instructorEarnings' } } },
        ])
      : [];

  const earningsByCourse = new Map(earningsAgg.map((row) => [row._id.toString(), row.earnings || 0]));
  const coursesWithEarnings = courses.map((c) => ({
    ...c,
    earnings: earningsByCourse.get(c._id.toString()) || 0,
  }));

  const totalCourses = courses.length;
  const publishedCourses = courses.filter((c) => c.status === 'published').length;
  const totalStudents = courses.reduce((sum, c) => sum + (c.totalEnrollments || 0), 0);
  const totalEarnings = earningsAgg.reduce((sum, row) => sum + (row.earnings || 0), 0);

  return {
    stats: {
      totalCourses,
      publishedCourses,
      totalStudents,
      totalEarnings,
    },
    recentCourses: coursesWithEarnings,
  };
}

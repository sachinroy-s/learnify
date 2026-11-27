import mongoose from 'mongoose';
import { AppError } from '../../middleware/error.middleware.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { Course } from '../courses/course.model.js';
import { Enrollment } from '../enrollments/enrollment.model.js';
import { Review } from './review.model.js';

export async function listCourseReviews(courseId, query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 10 });
  const [reviews, total] = await Promise.all([
    Review.find({ course: courseId })
      .populate('student', 'name avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments({ course: courseId }),
  ]);

  return { reviews, meta: buildPaginationMeta({ page, limit, total }) };
}

export async function recalculateCourseRating(courseId) {
  const stats = await Review.aggregate([
    { $match: { course: new mongoose.Types.ObjectId(courseId) } },
    { $group: { _id: '$course', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  const averageRating = stats[0] ? Number(stats[0].avg.toFixed(2)) : 0;
  const totalReviews = stats[0] ? stats[0].count : 0;

  await Course.findByIdAndUpdate(courseId, { averageRating, totalReviews });
  return { averageRating, totalReviews };
}

export async function upsertCourseReview(studentId, courseId, { rating, comment = '' }) {
  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
    enrollmentStatus: 'active',
  }).lean();

  if (!enrollment) {
    throw new AppError('Only enrolled students can review this course', 403, 'NOT_ENROLLED');
  }

  const review = await Review.findOneAndUpdate(
    { student: studentId, course: courseId },
    { rating, comment },
    { upsert: true, new: true, runValidators: true }
  );

  await recalculateCourseRating(courseId);
  return review;
}

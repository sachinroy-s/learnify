import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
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

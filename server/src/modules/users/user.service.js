import { AppError } from '../../middleware/error.middleware.js';
import { Course } from '../courses/course.model.js';
import { User } from './user.model.js';

export async function getInstructorPublicProfile(instructorId) {
  const instructor = await User.findOne({
    _id: instructorId,
    role: { $in: ['instructor', 'admin'] },
    accountStatus: 'active',
  })
    .select('name avatar headline bio socialLinks createdAt')
    .lean();

  if (!instructor) {
    throw new AppError('Instructor not found', 404, 'INSTRUCTOR_NOT_FOUND');
  }

  const courses = await Course.find({ instructor: instructor._id, status: 'published' })
    .populate('category', 'name slug')
    .populate('instructor', 'name avatar headline')
    .sort({ totalEnrollments: -1 })
    .lean();

  const totalStudents = courses.reduce((sum, c) => sum + (c.totalEnrollments || 0), 0);
  const ratedCourses = courses.filter((c) => c.totalReviews > 0);
  const averageRating =
    ratedCourses.length > 0
      ? Number(
          (
            ratedCourses.reduce((sum, c) => sum + c.averageRating, 0) / ratedCourses.length
          ).toFixed(2)
        )
      : 0;

  return {
    instructor,
    courses,
    stats: {
      totalCourses: courses.length,
      totalStudents,
      averageRating,
    },
  };
}

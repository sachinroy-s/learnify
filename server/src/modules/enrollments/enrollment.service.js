import { AppError } from '../../middleware/error.middleware.js';
import { Course } from '../courses/course.model.js';
import { Notification } from '../notifications/notification.model.js';
import { Progress } from '../progress/progress.model.js';
import { Enrollment } from './enrollment.model.js';

export async function activateEnrollment({ studentId, courseId, paymentId = null, courseTitle = '' }) {
  let enrollment = await Enrollment.findOne({ student: studentId, course: courseId });
  let isNew = false;

  if (!enrollment) {
    enrollment = await Enrollment.create({
      student: studentId,
      course: courseId,
      payment: paymentId,
      enrollmentStatus: 'active',
    });
    isNew = true;
  }

  await Progress.updateOne(
    { student: studentId, course: courseId },
    { $setOnInsert: { student: studentId, course: courseId } },
    { upsert: true }
  );

  if (isNew) {
    await Promise.all([
      Course.findByIdAndUpdate(courseId, { $inc: { totalEnrollments: 1 } }),
      Notification.create({
        recipient: studentId,
        type: 'enrollment',
        title: courseTitle ? `Enrolled in ${courseTitle}` : 'Enrollment Confirmed',
        message: 'You can start learning right away.',
        link: `/learn/${courseId}`,
      }),
    ]);
  }

  return { enrollment, isNew };
}

export async function enrollFreeCourse(studentId, courseId) {
  const course = await Course.findById(courseId).lean();
  if (!course || course.status !== 'published') {
    throw new AppError('Course not found or unavailable', 404, 'COURSE_NOT_FOUND');
  }

  if (course.instructor && course.instructor.toString() === studentId.toString()) {
    throw new AppError('Teachers cannot enroll in their own course', 403, 'SELF_ENROLLMENT_FORBIDDEN');
  }

  const effectivePrice =
    course.discountPrice !== null && course.discountPrice !== undefined && course.discountPrice < course.price
      ? course.discountPrice
      : course.price;

  if (effectivePrice > 0) {
    throw new AppError('Paid courses require checkout before enrollment', 400, 'PAYMENT_REQUIRED');
  }

  const existing = await Enrollment.findOne({ student: studentId, course: courseId }).lean();
  if (existing) {
    throw new AppError('You are already enrolled in this course', 409, 'ALREADY_ENROLLED');
  }

  const { enrollment } = await activateEnrollment({
    studentId,
    courseId,
    courseTitle: course.title,
  });

  return enrollment;
}

export async function getMyLearning(studentId) {
  const enrollments = await Enrollment.find({ student: studentId, enrollmentStatus: 'active' })
    .populate({
      path: 'course',
      select: 'title slug thumbnail totalDuration totalLessons instructor category',
      populate: [
        { path: 'instructor', select: 'name' },
        { path: 'category', select: 'name' },
      ],
    })
    .sort({ enrolledAt: -1 })
    .lean();

  const progressDocs = await Progress.find({ student: studentId }).lean();
  const progressMap = new Map(progressDocs.map((p) => [p.course.toString(), p]));

  return enrollments
    .filter((e) => e.course)
    .map((e) => ({
      ...e,
      progress: progressMap.get(e.course._id.toString()) || {
        completionPercentage: 0,
        completedLessons: [],
        lastWatchedPosition: 0,
      },
    }));
}

export async function checkEnrollment(studentId, courseId) {
  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
    enrollmentStatus: 'active',
  }).lean();
  return { isEnrolled: Boolean(enrollment), enrollment };
}

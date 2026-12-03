import { AppError } from '../../middleware/error.middleware.js';
import { assertCourseOwnership, recalculateCourseStats } from '../courses/course.service.js';
import { Section } from '../sections/section.model.js';
import { Lesson } from './lesson.model.js';

export async function createLesson(sectionId, user, payload) {
  const section = await Section.findById(sectionId);
  if (!section) throw new AppError('Section not found', 404, 'SECTION_NOT_FOUND');
  const course = await assertCourseOwnership(section.course, user);
  if (user.role !== 'admin' && !['draft', 'rejected'].includes(course.status)) {
    throw new AppError('Curriculum can only be modified while course is draft or rejected', 400, 'COURSE_LOCKED');
  }

  const count = await Lesson.countDocuments({ section: section._id });
  const lesson = await Lesson.create({
    ...payload,
    course: section.course,
    section: section._id,
    order: payload.order ?? count,
  });

  await recalculateCourseStats(section.course);
  return lesson;
}

export async function updateLesson(lessonId, user, payload) {
  const lesson = await Lesson.findById(lessonId);
  if (!lesson) throw new AppError('Lesson not found', 404, 'LESSON_NOT_FOUND');
  await assertCourseOwnership(lesson.course, user);

  Object.assign(lesson, payload);
  await lesson.save();
  await recalculateCourseStats(lesson.course);
  return lesson;
}

export async function deleteLesson(lessonId, user) {
  const lesson = await Lesson.findById(lessonId);
  if (!lesson) throw new AppError('Lesson not found', 404, 'LESSON_NOT_FOUND');
  await assertCourseOwnership(lesson.course, user);

  await Lesson.findByIdAndDelete(lesson._id);
  await recalculateCourseStats(lesson.course);
}

export async function reorderLessons(sectionId, user, orderedIds) {
  const section = await Section.findById(sectionId);
  if (!section) throw new AppError('Section not found', 404, 'SECTION_NOT_FOUND');
  await assertCourseOwnership(section.course, user);

  const ops = orderedIds.map((id, index) => ({
    updateOne: {
      filter: { _id: id, section: section._id },
      update: { $set: { order: index } },
    },
  }));
  if (ops.length > 0) {
    await Lesson.bulkWrite(ops);
  }
}


import { Enrollment } from '../enrollments/enrollment.model.js';
import { getSignedDeliveryUrl } from '../../config/cloudinary.js';

export async function getPlayableLesson(lessonId, user) {
  const lesson = await Lesson.findById(lessonId).lean();
  if (!lesson) throw new AppError('Lesson not found', 404, 'LESSON_NOT_FOUND');

  if (!lesson.isPreview) {
    if (!user) {
      throw new AppError('Authentication required to view this lesson', 401, 'UNAUTHORIZED');
    }
    const isAdmin = user.role === 'admin';
    if (!isAdmin) {
      const enrollment = await Enrollment.findOne({
        student: user._id,
        course: lesson.course,
        enrollmentStatus: 'active',
      }).lean();
      if (!enrollment) {
        throw new AppError('Enroll in this course to access this lesson', 403, 'NOT_ENROLLED');
      }
    }
  }

  const signedVideoUrl = lesson.videoPublicId
    ? getSignedDeliveryUrl({ publicId: lesson.videoPublicId, resourceType: 'video' })
    : null;

  return {
    ...lesson,
    playbackUrl: signedVideoUrl || lesson.videoUrl,
  };
}

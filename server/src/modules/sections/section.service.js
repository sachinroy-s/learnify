import { AppError } from '../../middleware/error.middleware.js';
import { assertCourseOwnership, recalculateCourseStats } from '../courses/course.service.js';
import { Lesson } from '../lessons/lesson.model.js';
import { Section } from './section.model.js';

export async function createSection(courseId, user, payload) {
  const course = await assertCourseOwnership(courseId, user);
  if (user.role !== 'admin' && !['draft', 'rejected'].includes(course.status)) {
    throw new AppError('Curriculum can only be modified while course is draft or rejected', 400, 'COURSE_LOCKED');
  }
  const count = await Section.countDocuments({ course: courseId });
  return Section.create({
    course: courseId,
    title: payload.title,
    description: payload.description || '',
    order: payload.order ?? count,
  });
}

export async function updateSection(sectionId, user, payload) {
  const section = await Section.findById(sectionId);
  if (!section) throw new AppError('Section not found', 404, 'SECTION_NOT_FOUND');
  await assertCourseOwnership(section.course, user);

  Object.assign(section, payload);
  await section.save();
  return section;
}

export async function deleteSection(sectionId, user) {
  const section = await Section.findById(sectionId);
  if (!section) throw new AppError('Section not found', 404, 'SECTION_NOT_FOUND');
  await assertCourseOwnership(section.course, user);

  await Lesson.deleteMany({ section: section._id });
  await Section.findByIdAndDelete(section._id);
  await recalculateCourseStats(section.course);
}

export async function reorderSections(courseId, user, orderedIds) {
  await assertCourseOwnership(courseId, user);
  const ops = orderedIds.map((id, index) => ({
    updateOne: {
      filter: { _id: id, course: courseId },
      update: { $set: { order: index } },
    },
  }));
  if (ops.length > 0) {
    await Section.bulkWrite(ops);
  }
}

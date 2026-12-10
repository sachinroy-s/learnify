import crypto from 'crypto';
import { AppError } from '../../middleware/error.middleware.js';
import { Certificate } from '../certificates/certificate.model.js';
import { Course } from '../courses/course.model.js';
import { Enrollment } from '../enrollments/enrollment.model.js';
import { Lesson } from '../lessons/lesson.model.js';
import { Notification } from '../notifications/notification.model.js';
import { Section } from '../sections/section.model.js';
import { Progress } from './progress.model.js';

async function assertEnrolled(studentId, courseId) {
  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
    enrollmentStatus: 'active',
  }).lean();
  if (!enrollment) {
    throw new AppError('You must be enrolled in this course', 403, 'NOT_ENROLLED');
  }
  return enrollment;
}

export async function getCourseLearningState(studentId, courseId) {
  await assertEnrolled(studentId, courseId);

  const [course, sections, lessons, progress] = await Promise.all([
    Course.findById(courseId).populate('instructor', 'name').lean(),
    Section.find({ course: courseId }).sort({ order: 1 }).lean(),
    Lesson.find({ course: courseId }).sort({ order: 1 }).lean(),
    Progress.findOne({ student: studentId, course: courseId }).lean(),
  ]);

  if (!course) throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');

  const lessonsBySection = new Map();
  for (const l of lessons) {
    const k = l.section.toString();
    if (!lessonsBySection.has(k)) lessonsBySection.set(k, []);
    lessonsBySection.get(k).push(l);
  }

  return {
    course,
    curriculum: sections.map((s) => ({ ...s, lessons: lessonsBySection.get(s._id.toString()) || [] })),
    progress: progress || {
      completedLessons: [],
      reachedEndLessons: [],
      lastAccessedLesson: lessons[0]?._id || null,
      lastWatchedPosition: 0,
      completionPercentage: 0,
    },
  };
}

export async function updateWatchPosition(studentId, courseId, { lessonId, positionSeconds }) {
  await assertEnrolled(studentId, courseId);

  return Progress.findOneAndUpdate(
    { student: studentId, course: courseId },
    {
      $set: {
        lastAccessedLesson: lessonId,
        lastWatchedPosition: Math.max(0, Math.round(positionSeconds || 0)),
      },
    },
    { upsert: true, new: true }
  );
}

function isPlaceholderLesson(lesson) {
  if (!lesson) return true;
  if (lesson.videoProvider === 'youtube') {
    return !lesson.youtubeVideoId || lesson.youtubeVideoId === 'REPLACE_ME';
  }
  return !lesson.videoUrl;
}

export async function markLessonReachedEnd(studentId, courseId, lessonId) {
  await assertEnrolled(studentId, courseId);

  const lesson = await Lesson.findOne({ _id: lessonId, course: courseId }).lean();
  if (!lesson) throw new AppError('Lesson not found in this course', 404, 'LESSON_NOT_FOUND');

  if (isPlaceholderLesson(lesson)) {
    throw new AppError(
      'Video coming soon, this lesson cannot be completed yet',
      400,
      'PLACEHOLDER_LESSON'
    );
  }

  const progress = await Progress.findOneAndUpdate(
    { student: studentId, course: courseId },
    { $addToSet: { reachedEndLessons: lesson._id } },
    { upsert: true, new: true }
  );

  return { progress };
}

export async function toggleLessonCompletion(studentId, courseId, lessonId) {
  await assertEnrolled(studentId, courseId);

  const lesson = await Lesson.findOne({ _id: lessonId, course: courseId }).lean();
  if (!lesson) throw new AppError('Lesson not found in this course', 404, 'LESSON_NOT_FOUND');

  if (isPlaceholderLesson(lesson)) {
    throw new AppError(
      'Video coming soon, this lesson cannot be completed yet',
      400,
      'PLACEHOLDER_LESSON'
    );
  }

  let progress = await Progress.findOne({ student: studentId, course: courseId });
  if (!progress) {
    progress = await Progress.create({
      student: studentId,
      course: courseId,
      completedLessons: [],
      reachedEndLessons: [],
    });
  }

  const alreadyCompleted = progress.completedLessons.some((id) => id.toString() === lessonId.toString());
  if (!alreadyCompleted) {
    const hasReachedEnd = (progress.reachedEndLessons || []).some(
      (id) => id.toString() === lessonId.toString()
    );
    if (!hasReachedEnd) {
      throw new AppError('Finish the video first', 400, 'VIDEO_NOT_FINISHED');
    }
    progress.completedLessons.push(lessonId);
  }

  const totalLessons = await Lesson.countDocuments({ course: courseId });
  const pct = totalLessons > 0 ? Math.min(100, Math.round((progress.completedLessons.length / totalLessons) * 100)) : 0;
  progress.completionPercentage = pct;

  let certificate = null;
  if (pct === 100) {
    if (!progress.completedAt) progress.completedAt = new Date();
    const existingCert = await Certificate.findOne({ student: studentId, course: courseId }).lean();
    if (!existingCert) {
      const certNum = `LRN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      certificate = await Certificate.create({
        student: studentId,
        course: courseId,
        certificateNumber: certNum,
      });
      await Notification.create({
        recipient: studentId,
        type: 'certificate',
        title: 'Certificate Earned!',
        message: `You completed 100% of the course. Certificate ID: ${certNum}`,
        link: '/student/certificates',
      });
    } else {
      certificate = existingCert;
    }
  } else {
    progress.completedAt = null;
  }

  await progress.save();
  await Enrollment.findOneAndUpdate(
    { student: studentId, course: courseId },
    { progress: pct, completedLessons: progress.completedLessons }
  );
  return { progress, certificate };
}

import crypto from 'crypto';
import { AppError } from '../../middleware/error.middleware.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { Category } from '../categories/category.model.js';
import { Lesson } from '../lessons/lesson.model.js';
import { Review } from '../reviews/review.model.js';
import { Section } from '../sections/section.model.js';
import { User } from '../users/user.model.js';
import { Course } from './course.model.js';
import { withEffectivePrice } from '../../utils/pricing.js';

function slugifyTitle(title) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
}

export async function assertCourseOwnership(courseId, user) {
  const course = await Course.findById(courseId);
  if (!course) {
    throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');
  }
  if (user.role !== 'admin' && course.instructor.toString() !== user._id.toString()) {
    throw new AppError('You do not own this course', 403, 'FORBIDDEN');
  }
  return course;
}

export async function recalculateCourseStats(courseId) {
  const lessons = await Lesson.find({ course: courseId }).select('duration').lean();
  const totalLessons = lessons.length;
  const totalDuration = lessons.reduce((sum, l) => sum + (l.duration || 0), 0);
  await Course.findByIdAndUpdate(courseId, { totalLessons, totalDuration });
}

const SORT_MAP = {
  popular: { totalEnrollments: -1, averageRating: -1 },
  rating: { averageRating: -1, totalReviews: -1 },
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
};

export async function listPublishedCourses(query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { status: 'published' };

  if (query.q && query.q.trim()) {
    const regex = new RegExp(query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { subtitle: regex }];
  }

  if (query.category) {
    const cat = await Category.findOne({ slug: query.category }).select('_id').lean();
    if (cat) filter.category = cat._id;
    else return { courses: [], meta: buildPaginationMeta({ page, limit, total: 0 }) };
  }

  if (query.difficulty && query.difficulty !== 'all') {
    filter.difficulty = query.difficulty;
  }

  if (query.price === 'free') {
    filter.price = 0;
  } else if (query.price === 'paid') {
    filter.price = { $gt: 0 };
  }

  if (query.minRating) {
    const min = Number(query.minRating);
    if (!Number.isNaN(min)) {
      filter.averageRating = { $gte: min };
    }
  }

  const sort = SORT_MAP[query.sort] || SORT_MAP.popular;

  const [courses, total] = await Promise.all([
    Course.find(filter)
      .populate('instructor', 'name avatar headline')
      .populate('category', 'name slug')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Course.countDocuments(filter),
  ]);

  return {
    courses: courses.map(withEffectivePrice),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getMarketplaceHighlights() {
  const [featuredCourses, trendingCourses, categories, instructors] = await Promise.all([
    Course.find({ status: 'published', isFeatured: true })
      .populate('instructor', 'name avatar headline')
      .populate('category', 'name slug')
      .sort({ averageRating: -1 })
      .limit(4)
      .lean(),
    Course.find({ status: 'published' })
      .populate('instructor', 'name avatar headline')
      .populate('category', 'name slug')
      .sort({ totalEnrollments: -1, createdAt: -1 })
      .limit(8)
      .lean(),
    Category.find({ isActive: true }).sort({ name: 1 }).limit(8).lean(),
    User.find({ role: 'teacher', accountStatus: 'active' })
      .select('name avatar headline bio')
      .limit(4)
      .lean(),
  ]);

  return {
    featuredCourses: featuredCourses.map(withEffectivePrice),
    trendingCourses: trendingCourses.map(withEffectivePrice),
    categories,
    instructors,
  };
}

export async function getPublishedCourseBySlug(slug) {
  const course = await Course.findOne({ slug, status: 'published' })
    .populate('instructor', 'name avatar headline bio socialLinks')
    .populate('category', 'name slug')
    .lean();

  if (!course) {
    throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');
  }

  const [sections, lessons, reviews] = await Promise.all([
    Section.find({ course: course._id }).sort({ order: 1 }).lean(),
    Lesson.find({ course: course._id })
      .select('section title description duration order isPreview videoUrl')
      .sort({ order: 1 })
      .lean(),
    Review.find({ course: course._id })
      .populate('student', 'name avatar')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  // Strip videoUrl from non-preview lessons so paid content is never exposed publicly
  const lessonsBySection = new Map();
  for (const lesson of lessons) {
    const safeLesson = {
      _id: lesson._id,
      section: lesson.section,
      title: lesson.title,
      description: lesson.description,
      duration: lesson.duration,
      order: lesson.order,
      isPreview: lesson.isPreview,
      previewVideoUrl: lesson.isPreview ? lesson.videoUrl : undefined,
    };
    const key = lesson.section.toString();
    if (!lessonsBySection.has(key)) lessonsBySection.set(key, []);
    lessonsBySection.get(key).push(safeLesson);
  }

  const curriculum = sections.map((sec) => ({
    ...sec,
    lessons: lessonsBySection.get(sec._id.toString()) || [],
  }));

  return { course: withEffectivePrice(course), curriculum, reviews };
}

export async function getPublishedCourseById(courseId) {
  const course = await Course.findOne({ _id: courseId, status: 'published' })
    .populate('instructor', 'name avatar headline')
    .populate('category', 'name slug')
    .lean();

  if (!course) {
    throw new AppError('Course not found', 404, 'COURSE_NOT_FOUND');
  }

  return withEffectivePrice(course);
}


export async function listInstructorCourses(instructorId) {
  return Course.find({ instructor: instructorId })
    .populate('category', 'name slug')
    .sort({ updatedAt: -1 })
    .lean();
}

export async function getInstructorCourseDetails(courseId, user) {
  const course = await assertCourseOwnership(courseId, user);
  const [sections, lessons] = await Promise.all([
    Section.find({ course: course._id }).sort({ order: 1 }).lean(),
    Lesson.find({ course: course._id }).sort({ order: 1 }).lean(),
  ]);

  const lessonsBySection = new Map();
  for (const lesson of lessons) {
    const key = lesson.section.toString();
    if (!lessonsBySection.has(key)) lessonsBySection.set(key, []);
    lessonsBySection.get(key).push(lesson);
  }

  return {
    course,
    curriculum: sections.map((sec) => ({
      ...sec,
      lessons: lessonsBySection.get(sec._id.toString()) || [],
    })),
  };
}

export async function createInstructorCourse(instructorId, payload) {
  const category = await Category.findById(payload.category).lean();
  if (!category) {
    throw new AppError('Selected category does not exist', 400, 'INVALID_CATEGORY');
  }

  const slug = slugifyTitle(payload.title);
  return Course.create({
    ...payload,
    slug,
    instructor: instructorId,
    status: 'draft',
  });
}

export async function updateInstructorCourse(courseId, user, payload) {
  const course = await assertCourseOwnership(courseId, user);
  if (user.role !== 'admin' && !['draft', 'rejected'].includes(course.status)) {
    throw new AppError(
      'Courses can only be edited while in draft or rejected status',
      400,
      'COURSE_LOCKED'
    );
  }
  if (payload.discountPrice !== undefined && payload.discountPrice !== null) {
    const nextPrice = payload.price !== undefined ? payload.price : course.price;
    if (payload.discountPrice >= nextPrice) {
      throw new AppError('Discount price must be less than regular price', 400, 'INVALID_PRICE');
    }
  }
  Object.assign(course, payload);
  await course.save();
  return course;
}

export async function deleteInstructorCourse(courseId, user) {
  const course = await assertCourseOwnership(courseId, user);
  if (user.role !== 'admin' && !['draft', 'rejected'].includes(course.status)) {
    throw new AppError(
      'Courses can only be deleted while in draft or rejected status',
      400,
      'COURSE_LOCKED'
    );
  }
  if (course.totalEnrollments > 0) {
    throw new AppError('Cannot delete a course with enrolled students', 400, 'COURSE_HAS_ENROLLMENTS');
  }
  await Promise.all([
    Lesson.deleteMany({ course: course._id }),
    Section.deleteMany({ course: course._id }),
    Course.findByIdAndDelete(course._id),
  ]);
}

export async function submitCourseForReview(courseId, user) {
  const course = await assertCourseOwnership(courseId, user);
  if (!['draft', 'rejected'].includes(course.status)) {
    throw new AppError('Only draft or rejected courses can be submitted for review', 400, 'INVALID_STATUS');
  }

  const [sectionCount, lessonCount] = await Promise.all([
    Section.countDocuments({ course: course._id }),
    Lesson.countDocuments({ course: course._id }),
  ]);

  if (sectionCount < 1 || lessonCount < 1) {
    throw new AppError(
      'Course must have at least 1 section and 1 lesson before submitting for review',
      400,
      'INCOMPLETE_CURRICULUM'
    );
  }

  course.status = 'pending';
  course.rejectionReason = '';
  await course.save();
  return course;
}

import { AppError } from '../../middleware/error.middleware.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { Category } from '../categories/category.model.js';
import { Lesson } from '../lessons/lesson.model.js';
import { Review } from '../reviews/review.model.js';
import { Section } from '../sections/section.model.js';
import { User } from '../users/user.model.js';
import { Course } from './course.model.js';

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

  return { courses, meta: buildPaginationMeta({ page, limit, total }) };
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
    User.find({ role: 'instructor', accountStatus: 'active' })
      .select('name avatar headline bio')
      .limit(4)
      .lean(),
  ]);

  return { featuredCourses, trendingCourses, categories, instructors };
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

  return { course, curriculum, reviews };
}

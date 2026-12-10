import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Category } from '../modules/categories/category.model.js';
import { Course } from '../modules/courses/course.model.js';
import { importYouTubeCourse, recalculateCourseStats } from '../modules/courses/course.service.js';
import { Enrollment } from '../modules/enrollments/enrollment.model.js';
import { Lesson } from '../modules/lessons/lesson.model.js';
import { Payment } from '../modules/payments/payment.model.js';
import { Section } from '../modules/sections/section.model.js';
import { User } from '../modules/users/user.model.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const YOUTUBE_FREE_COURSES_PATH = path.resolve(__dirname, '../seed/youtubeFreeCourses.json');
const PLACEHOLDER_THUMBNAIL = { url: '/course-placeholder.svg', publicId: '' };

const DEFAULT_CATEGORIES = [
  {
    name: 'Web Development',
    slug: 'web-development',
    description: 'Full-stack React, Node.js, and modern web engineering.',
  },
  {
    name: 'UI/UX Design',
    slug: 'ui-ux-design',
    description: 'Design systems, typography, Figma, and product craft.',
  },
  {
    name: 'Data Science',
    slug: 'data-science',
    description: 'Python, machine learning, and data analytics.',
  },
];

function toSeedSlug(title) {
  return `yt-${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70)}`;
}

export function loadYouTubeFreeCourses() {
  const raw = fs.readFileSync(YOUTUBE_FREE_COURSES_PATH, 'utf-8');
  const parsed = JSON.parse(raw);
  const items = Array.isArray(parsed) ? parsed : parsed.courses || [];
  return items.map((item) => ({
    slug: item.slug || toSeedSlug(item.title),
    title: item.title,
    url: item.url,
    categorySlug: item.category || item.categorySlug,
    difficulty: item.difficulty || 'beginner',
    language: item.language || 'English',
    price: 0,
  }));
}

export const YOUTUBE_FREE_COURSES = loadYouTubeFreeCourses();

export const DEMO_PAID_COURSES = [
  {
    slug: 'demo-mern-stack',
    title: 'MERN Stack',
    subtitle: 'Build full-stack web apps with MongoDB, Express, React, and Node.js.',
    description:
      'Learn how to set up Node and Express, model data in MongoDB with JWT authentication, and connect a React frontend for deployment.',
    categorySlug: 'web-development',
    difficulty: 'intermediate',
    language: 'English',
    price: 999,
    previewVideo: {
      youtubeVideoId: '98BzS5Oz5E4',
      duration: 425,
      channelName: 'Net Ninja',
      channelUrl: 'https://www.youtube.com/channel/UCW5YeuERMmlnqo4oq8vwUpg',
    },
    learningObjectives: [
      'Set up a Node.js and Express server from scratch',
      'Design MongoDB models and REST API endpoints',
      'Implement JWT authentication for protected routes',
      'Build React components, connect the API, and deploy',
    ],
    sections: [
      { title: 'Setup & Basics', lessons: ['What is MERN', 'Node setup', 'Express server'] },
      { title: 'Backend', lessons: ['MongoDB models', 'REST APIs', 'JWT auth'] },
      { title: 'Frontend', lessons: ['React components', 'Connecting the API', 'Deployment'] },
    ],
  },
  {
    slug: 'demo-react-mastery',
    title: 'React Mastery',
    subtitle: 'Master modern React fundamentals, routing, state management, and deployment.',
    description:
      'Progress from JSX, props, and hooks to Context API, React Router, form handling, and deploying a real-world React project.',
    categorySlug: 'web-development',
    difficulty: 'intermediate',
    language: 'English',
    price: 799,
    previewVideo: {
      youtubeVideoId: 'uvEAvxWvwOs',
      duration: 729,
      channelName: 'Bro Code',
      channelUrl: 'https://www.youtube.com/channel/UC4SVo0Ue36XCfOyb5Lh1viQ',
    },
    learningObjectives: [
      'Build reusable UI components with JSX, props, state, and events',
      'Use React Hooks and Context API for shared state',
      'Configure multi-page navigation with React Router and handle forms',
      'Structure a real React project, integrate APIs, and deploy',
    ],
    sections: [
      { title: 'Core', lessons: ['JSX & props', 'State & events', 'Hooks'] },
      { title: 'Advanced', lessons: ['Context API', 'React Router', 'Forms'] },
      { title: 'Real Project', lessons: ['Folder structure', 'API calls', 'Deploy'] },
    ],
  },
  {
    slug: 'demo-spring-boot-for-beginners',
    title: 'Spring Boot for Beginners',
    subtitle: 'Create production-ready Java REST APIs with Spring Boot, JPA, and JWT security.',
    description:
      'Start with a Java refresher and Spring Boot setup, build CRUD APIs with JPA repositories, and add validation, error handling, and JWT security.',
    categorySlug: 'web-development',
    difficulty: 'intermediate',
    language: 'English',
    price: 1199,
    previewVideo: {
      youtubeVideoId: 'RRubcjpTkks',
      duration: 840,
      channelName: 'Alex Lee',
      channelUrl: 'https://www.youtube.com/channel/UC_fFL5jgoCOrwAVoM_fBYwA',
    },
    learningObjectives: [
      'Configure a Spring Boot project and write your first REST controller',
      'Model relational entities with JPA and Spring Data repositories',
      'Build full CRUD APIs with request validation and exception handling',
      'Secure backend endpoints with JWT authentication',
    ],
    sections: [
      { title: 'Intro', lessons: ['Java refresher', 'Spring Boot setup', 'First REST controller'] },
      { title: 'Data', lessons: ['JPA & entities', 'Repositories', 'CRUD API'] },
      { title: 'Production', lessons: ['Validation', 'Exception handling', 'JWT security'] },
    ],
  },
  {
    slug: 'demo-machine-learning',
    title: 'Machine Learning',
    subtitle: 'Understand core ML algorithms, data preparation, model evaluation, and deployment.',
    description:
      'Build a strong foundation in NumPy and data cleaning, train regression and classification models, and complete a house price prediction project.',
    categorySlug: 'data-science',
    difficulty: 'intermediate',
    language: 'English',
    price: 1499,
    previewVideo: {
      youtubeVideoId: 'qYNweeDHiyU',
      duration: 601,
      channelName: 'IBM Technology',
      channelUrl: 'https://www.youtube.com/channel/UCKWaEZ-_VweaEx1j62do_vQ',
    },
    learningObjectives: [
      'Prepare datasets with NumPy basics and data cleaning techniques',
      'Train linear regression and classification models',
      'Evaluate model performance with standard ML metrics',
      'Build, tune, and save a house price prediction model',
    ],
    sections: [
      { title: 'Foundations', lessons: ['What is ML', 'NumPy basics', 'Data cleaning'] },
      { title: 'Models', lessons: ['Linear regression', 'Classification', 'Evaluating models'] },
      { title: 'Project', lessons: ['House price prediction', 'Improving accuracy', 'Saving a model'] },
    ],
  },
  {
    slug: 'demo-data-analysis-with-pandas',
    title: 'Data Analysis with Pandas',
    subtitle: 'Clean, filter, group, and visualize tabular datasets using Python Pandas.',
    description:
      'Learn Series and DataFrames, handle missing values and grouping operations, and build a sales dashboard insights project.',
    categorySlug: 'data-science',
    difficulty: 'beginner',
    language: 'English',
    price: 699,
    previewVideo: {
      youtubeVideoId: 'zmdjNSmRXF4',
      duration: 2015,
      channelName: 'Corey Schafer',
      channelUrl: 'https://www.youtube.com/channel/UCCezIgC97PvUuR4_gbFUs5g',
    },
    learningObjectives: [
      'Work with Pandas Series, DataFrames, and CSV files',
      'Select, filter, and clean missing values in real datasets',
      'Summarize business metrics using grouping and aggregation',
      'Visualize trends and deliver a sales dashboard project',
    ],
    sections: [
      { title: 'Basics', lessons: ['Series & DataFrames', 'Reading CSV', 'Selecting data'] },
      { title: 'Cleaning', lessons: ['Missing values', 'Filtering', 'Grouping'] },
      { title: 'Insights', lessons: ['Visualizing data', 'Sales dashboard', 'Final project'] },
    ],
  },
  {
    slug: 'demo-design-systems',
    title: 'Design Systems',
    subtitle: 'Design scalable component libraries, tokens, and developer handoff workflows.',
    description:
      'Define color, typography, spacing, and grids, build reusable Figma variants, and document design tokens for seamless developer handoff.',
    categorySlug: 'ui-ux-design',
    difficulty: 'intermediate',
    language: 'English',
    price: 899,
    previewVideo: {
      youtubeVideoId: 'YLo6g58vUm0',
      duration: 943,
      channelName: 'Figma',
      channelUrl: 'https://www.youtube.com/channel/UCQsVmhSa4X-G3lHlUtejzLA',
    },
    learningObjectives: [
      'Establish color, typography, spacing, and grid foundations',
      'Design reusable buttons, inputs, cards, and navigation components',
      'Organize component variants cleanly in Figma',
      'Document design tokens and collaborate effectively with developers',
    ],
    sections: [
      { title: 'Basics', lessons: ['What is a design system', 'Color & typography', 'Spacing & grids'] },
      { title: 'Components', lessons: ['Buttons & inputs', 'Cards & navigation', 'Variants in Figma'] },
      { title: 'Handoff', lessons: ['Documentation', 'Design tokens', 'Working with developers'] },
    ],
  },
  {
    slug: 'demo-ux-research',
    title: 'UX Research',
    subtitle: 'Run user interviews, synthesize personas and journey maps, and ship better UX.',
    description:
      'Practice user interviews and surveys, turn findings into personas, journey maps, and usability tests, and present an actionable UX case study.',
    categorySlug: 'ui-ux-design',
    difficulty: 'beginner',
    language: 'English',
    price: 499,
    previewVideo: {
      youtubeVideoId: 'kQ_6faxhyIw',
      duration: 1380,
      channelName: 'Grow with Google',
      channelUrl: 'https://www.youtube.com/channel/UC_fyAp919RnkKmBrMXGwnUQ',
    },
    learningObjectives: [
      'Plan and conduct effective user interviews and surveys',
      'Synthesize research into personas and user journey maps',
      'Run usability testing sessions to uncover friction points',
      'Report findings, prioritize fixes, and write a UX case study',
    ],
    sections: [
      { title: 'Basics', lessons: ['What is UX research', 'User interviews', 'Surveys'] },
      { title: 'Analysis', lessons: ['Personas', 'Journey maps', 'Usability testing'] },
      { title: 'Delivery', lessons: ['Reporting findings', 'Prioritizing fixes', 'Case study'] },
    ],
  },
];

async function ensureCategories() {
  const map = new Map();
  for (const cat of DEFAULT_CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, new: true }
    ).lean();
    map.set(cat.slug, doc);
  }
  return map;
}

async function ensureLearnifyLibraryTeacher() {
  const email = env.LEARNIFY_LIBRARY_EMAIL.toLowerCase();
  let teacher = await User.findOne({ email });
  if (!teacher) {
    const passwordHash = await bcrypt.hash(env.LEARNIFY_LIBRARY_PASSWORD, 10);
    teacher = await User.create({
      name: 'Learnify Library',
      email,
      passwordHash,
      role: 'teacher',
      headline: 'Curated & Demo Course Library',
      bio: 'Official Learnify library publishing curated free YouTube courses and interactive demo courses.',
      emailVerified: true,
      accountStatus: 'active',
      isActive: true,
    });
  }
  return teacher;
}

async function cleanupOutdatedLibraryDemoCourses(libraryTeacherId, targetSlugs) {
  const existingLibraryDemos = await Course.find({
    instructor: libraryTeacherId,
    isDemo: true,
  })
    .select('_id slug title')
    .lean();

  const outdated = existingLibraryDemos.filter((c) => !targetSlugs.has(c.slug));
  if (outdated.length === 0) return 0;

  const outdatedIds = outdated.map((c) => c._id);
  const [enrollmentCount, paymentCount] = await Promise.all([
    Enrollment.countDocuments({ course: { $in: outdatedIds } }),
    Payment.countDocuments({ course: { $in: outdatedIds } }),
  ]);

  if (enrollmentCount > 0 || paymentCount > 0) {
    throw new Error(
      `Cannot replace outdated demo courses (${outdated.map((c) => c.title).join(', ')}): found ${enrollmentCount} enrollment(s) and ${paymentCount} payment(s).`
    );
  }

  await Promise.all([
    Lesson.deleteMany({ course: { $in: outdatedIds } }),
    Section.deleteMany({ course: { $in: outdatedIds } }),
    Course.deleteMany({ _id: { $in: outdatedIds } }),
  ]);

  return outdated.length;
}

export async function seedBuiltInCourses({
  youtubeCourses = loadYouTubeFreeCourses(),
  demoCourses = DEMO_PAID_COURSES,
  apiKey = env.YOUTUBE_API_KEY,
} = {}) {
  const summary = { created: 0, updated: 0, skipped: 0, failed: 0 };

  const categories = await ensureCategories();
  const libraryTeacher = await ensureLearnifyLibraryTeacher();

  const targetDemoSlugs = new Set(demoCourses.map((d) => d.slug));
  await cleanupOutdatedLibraryDemoCourses(libraryTeacher._id, targetDemoSlugs);

  // 1. Seed 5 Free YouTube courses
  for (const entry of youtubeCourses) {
    try {
      if (!entry.url || entry.url === 'PASTE_YOUTUBE_LINK_HERE') {
        console.warn(`[seedCourses] Skipping "${entry.title}": URL is still PASTE_YOUTUBE_LINK_HERE.`);
        summary.skipped += 1;
        continue;
      }

      if (!apiKey) {
        console.warn(`[seedCourses] Skipping YouTube course "${entry.title}": YOUTUBE_API_KEY is missing.`);
        summary.skipped += 1;
        continue;
      }

      const existing = await Course.findOne({ slug: entry.slug }).select('_id language').lean();
      if (existing) {
        const targetLanguage = entry.language || 'English';
        if (existing.language !== targetLanguage) {
          await Course.updateOne({ _id: existing._id }, { $set: { language: targetLanguage } });
          summary.updated += 1;
        } else {
          summary.skipped += 1;
        }
        continue;
      }

      await importYouTubeCourse(libraryTeacher._id, {
        ...entry,
        status: 'published',
      });
      summary.created += 1;
    } catch (err) {
      if (err?.code === 'DUPLICATE_YOUTUBE_PLAYLIST') {
        summary.skipped += 1;
      } else {
        console.error(`[seedCourses] Failed YouTube course "${entry.title}":`, err.message);
        summary.failed += 1;
      }
    }
  }

  // 2. Seed 7 Paid Demo courses (idempotent by slug; updates thumbnail & preview lesson if changed)
  for (const demo of demoCourses) {
    const expectedThumbUrl = `/thumbnails/${demo.slug}.svg`;
    const expectedThumbAlt = `${demo.title} course thumbnail`;

    try {
      const existing = await Course.findOne({ slug: demo.slug })
        .select('_id thumbnail thumbnailAlt')
        .lean();
      if (existing) {
        let courseUpdated = false;
        if (
          existing.thumbnail?.url !== expectedThumbUrl ||
          (existing.thumbnailAlt || '') !== expectedThumbAlt
        ) {
          await Course.updateOne(
            { _id: existing._id },
            {
              $set: {
                thumbnail: { url: expectedThumbUrl, publicId: '' },
                thumbnailAlt: expectedThumbAlt,
              },
            }
          );
          courseUpdated = true;
        }

        const pv = demo.previewVideo;
        if (pv) {
          const firstSection = await Section.findOne({ course: existing._id }).sort({ order: 1 }).lean();
          const firstLesson = firstSection
            ? await Lesson.findOne({ course: existing._id, section: firstSection._id }).sort({ order: 1 }).lean()
            : null;

          if (
            firstLesson &&
            (firstLesson.youtubeVideoId !== pv.youtubeVideoId ||
              firstLesson.duration !== pv.duration ||
              (firstLesson.sourceChannelName || '') !== pv.channelName ||
              (firstLesson.sourceChannelUrl || '') !== pv.channelUrl)
          ) {
            await Lesson.updateOne(
              { _id: firstLesson._id },
              {
                $set: {
                  youtubeVideoId: pv.youtubeVideoId,
                  duration: pv.duration,
                  sourceChannelName: pv.channelName,
                  sourceChannelUrl: pv.channelUrl,
                },
              }
            );
            await recalculateCourseStats(existing._id);
            courseUpdated = true;
          }
        }
        if (courseUpdated) {
          summary.updated += 1;
        } else {
          summary.skipped += 1;
        }
        continue;
      }

      const category = categories.get(demo.categorySlug);
      if (!category) {
        throw new Error(`Missing category for slug ${demo.categorySlug}`);
      }

      const course = await Course.create({
        title: demo.title,
        slug: demo.slug,
        subtitle: demo.subtitle,
        description: demo.description,
        instructor: libraryTeacher._id,
        category: category._id,
        price: demo.price,
        discountPrice: null,
        language: demo.language || 'English',
        difficulty: demo.difficulty,
        learningObjectives: demo.learningObjectives,
        requirements: [],
        thumbnail: { url: expectedThumbUrl, publicId: '' },
        thumbnailAlt: expectedThumbAlt,
        status: 'published',
        isDemo: true,
        isExternal: false,
        totalEnrollments: 0,
      });

      for (let sIdx = 0; sIdx < demo.sections.length; sIdx += 1) {
        const secData = demo.sections[sIdx];
        const section = await Section.create({
          course: course._id,
          title: secData.title,
          order: sIdx + 1,
        });

        for (let lIdx = 0; lIdx < secData.lessons.length; lIdx += 1) {
          const lessonTitle = secData.lessons[lIdx];
          const isFirstPreview = sIdx === 0 && lIdx === 0;
          const pv = isFirstPreview ? demo.previewVideo : null;
          await Lesson.create({
            course: course._id,
            section: section._id,
            title: lessonTitle,
            description: '',
            videoProvider: 'youtube',
            youtubeVideoId: pv ? pv.youtubeVideoId : 'REPLACE_ME',
            sourceChannelName: pv ? pv.channelName : '',
            sourceChannelUrl: pv ? pv.channelUrl : '',
            duration: pv ? pv.duration : 600,
            startSeconds: 0,
            order: lIdx + 1,
            isPreview: isFirstPreview,
          });
        }
      }

      await recalculateCourseStats(course._id);
      summary.created += 1;
    } catch (err) {
      console.error(`[seedCourses] Failed demo course "${demo.title}":`, err.message);
      summary.failed += 1;
    }
  }

  console.log(
    `[seedCourses] Summary -> created: ${summary.created}, updated: ${summary.updated}, skipped: ${summary.skipped}, failed: ${summary.failed}`
  );
  return summary;
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isDirectRun) {
  connectDB()
    .then(() => seedBuiltInCourses())
    .then(() => disconnectDB())
    .catch(async (err) => {
      console.error('[seedCourses] Fatal error:', err);
      await disconnectDB();
      process.exit(1);
    });
}

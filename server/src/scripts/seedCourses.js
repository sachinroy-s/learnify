import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Category } from '../modules/categories/category.model.js';
import { Course } from '../modules/courses/course.model.js';
import { importYouTubeCourse, recalculateCourseStats } from '../modules/courses/course.service.js';
import { Lesson } from '../modules/lessons/lesson.model.js';
import { Section } from '../modules/sections/section.model.js';
import { User } from '../modules/users/user.model.js';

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

export const YOUTUBE_FREE_COURSES = [
  {
    slug: 'yt-modern-react-fundamentals',
    title: 'Modern React Fundamentals (Free Curated)',
    categorySlug: 'web-development',
    difficulty: 'beginner',
    language: 'English',
    price: 0,
    url: 'PASTE_YOUTUBE_LINK_HERE',
  },
  {
    slug: 'yt-nodejs-rest-apis',
    title: 'Node.js & Express REST APIs (Free Curated)',
    categorySlug: 'web-development',
    difficulty: 'intermediate',
    language: 'English',
    price: 0,
    url: 'PASTE_YOUTUBE_LINK_HERE',
  },
  {
    slug: 'yt-figma-ui-systems',
    title: 'Figma Design Systems Crash Course (Free Curated)',
    categorySlug: 'ui-ux-design',
    difficulty: 'beginner',
    language: 'English',
    price: 0,
    url: 'PASTE_YOUTUBE_LINK_HERE',
  },
  {
    slug: 'yt-python-data-analysis',
    title: 'Python for Data Analysis with Pandas (Free Curated)',
    categorySlug: 'data-science',
    difficulty: 'beginner',
    language: 'English',
    price: 0,
    url: 'PASTE_YOUTUBE_LINK_HERE',
  },
  {
    slug: 'yt-machine-learning-foundations',
    title: 'Machine Learning Foundations (Free Curated)',
    categorySlug: 'data-science',
    difficulty: 'intermediate',
    language: 'English',
    price: 0,
    url: 'PASTE_YOUTUBE_LINK_HERE',
  },
];

export const DEMO_PAID_COURSES = [
  {
    slug: 'demo-fullstack-mern-bootcamp',
    title: 'Full-Stack MERN Engineering Bootcamp',
    subtitle: 'Build and deploy scalable React, Node.js, Express, and MongoDB apps.',
    description:
      'A comprehensive project-based course covering REST architecture, authentication, state management, and production deployment.',
    categorySlug: 'web-development',
    difficulty: 'intermediate',
    language: 'English',
    price: 1499,
    discountPrice: 499,
    thumbnailUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&q=80',
    learningObjectives: [
      'Architect modular Express APIs with validation and RBAC',
      'Build responsive React interfaces with TanStack Query',
      'Model MongoDB schemas and indexes for real-world apps',
    ],
    requirements: ['Basic JavaScript and HTML/CSS familiarity'],
    sections: [
      {
        title: 'Backend Architecture',
        lessons: [
          { title: 'Course Overview & Architecture', duration: 360, isPreview: true },
          { title: 'MongoDB Schema Design & Indexing', duration: 640 },
        ],
      },
      {
        title: 'Frontend & Integration',
        lessons: [
          { title: 'React Query Data Fetching Patterns', duration: 520 },
          { title: 'Protected Routes & Role Guards', duration: 480 },
        ],
      },
    ],
  },
  {
    slug: 'demo-nextjs-typescript-production',
    title: 'Next.js & TypeScript for Production Apps',
    subtitle: 'Server components, type-safe APIs, and performance optimization.',
    description:
      'Master modern full-stack React with TypeScript, App Router patterns, caching strategies, and deployment workflows.',
    categorySlug: 'web-development',
    difficulty: 'advanced',
    language: 'English',
    price: 1999,
    discountPrice: 699,
    thumbnailUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&q=80',
    learningObjectives: [
      'Write end-to-end type-safe React and API layers',
      'Optimize Core Web Vitals and bundle size',
    ],
    requirements: ['Prior experience with React'],
    sections: [
      {
        title: 'TypeScript & Routing',
        lessons: [
          { title: 'Project Setup & Strict TypeScript', duration: 420, isPreview: true },
          { title: 'Server vs Client Component Boundaries', duration: 580 },
        ],
      },
      {
        title: 'Caching & Deployment',
        lessons: [
          { title: 'Revalidation and Edge Caching', duration: 510 },
          { title: 'Production Monitoring & Error Tracking', duration: 450 },
        ],
      },
    ],
  },
  {
    slug: 'demo-tailwind-ui-masterclass',
    title: 'Modern CSS & Tailwind UI Engineering',
    subtitle: 'Craft clean, accessible, responsive web interfaces at speed.',
    description:
      'Learn layout systems, design tokens, accessible components, and responsive patterns using Tailwind CSS.',
    categorySlug: 'web-development',
    difficulty: 'beginner',
    language: 'English',
    price: 999,
    discountPrice: 399,
    thumbnailUrl: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&q=80',
    learningObjectives: [
      'Build responsive grids and Flexbox layouts effortlessly',
      'Design reusable accessible UI component primitives',
    ],
    requirements: ['Basic HTML knowledge'],
    sections: [
      {
        title: 'Layout & Design Tokens',
        lessons: [
          { title: 'Utility-First Workflow & Tokens', duration: 340, isPreview: true },
          { title: 'Responsive Grids & Breakpoints', duration: 490 },
        ],
      },
      {
        title: 'Component Craft',
        lessons: [
          { title: 'Accessible Forms & Modals', duration: 530 },
          { title: 'Micro-interactions & Polish', duration: 410 },
        ],
      },
    ],
  },
  {
    slug: 'demo-ui-ux-design-systems',
    title: 'Product Design & UI/UX Systems',
    subtitle: 'From user research and wireframes to scalable Figma component libraries.',
    description:
      'Learn end-to-end product design: information architecture, typography, color hierarchy, and developer handoff.',
    categorySlug: 'ui-ux-design',
    difficulty: 'beginner',
    language: 'English',
    price: 1299,
    discountPrice: 449,
    thumbnailUrl: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800&q=80',
    learningObjectives: [
      'Create consistent typography and spacing scales',
      'Build reusable Figma variants and auto-layout components',
    ],
    requirements: ['No prior design experience required'],
    sections: [
      {
        title: 'Foundations of Visual Hierarchy',
        lessons: [
          { title: 'Typography, Contrast & Spacing', duration: 390, isPreview: true },
          { title: 'User Flows & Wireframing', duration: 510 },
        ],
      },
      {
        title: 'Design Systems in Practice',
        lessons: [
          { title: 'Component Variants & Tokens', duration: 600 },
          { title: 'Usability Testing & Handoff', duration: 460 },
        ],
      },
    ],
  },
  {
    slug: 'demo-ux-research-prototyping',
    title: 'UX Research & Interactive Prototyping',
    subtitle: 'Validate product ideas with structured user interviews and clickable prototypes.',
    description:
      'Master usability testing scripts, heuristic evaluations, and high-fidelity prototyping to ship user-centered products.',
    categorySlug: 'ui-ux-design',
    difficulty: 'intermediate',
    language: 'English',
    price: 1199,
    discountPrice: 499,
    thumbnailUrl: 'https://images.unsplash.com/photo-1586717791821-3f44a563fa4c?w=800&q=80',
    learningObjectives: [
      'Conduct unbiased user interviews and usability tests',
      'Turn research insights into interactive prototypes',
    ],
    requirements: ['Basic familiarity with Figma or any design tool'],
    sections: [
      {
        title: 'Qualitative & Quantitative UX Research',
        lessons: [
          { title: 'Planning Usability Studies', duration: 370, isPreview: true },
          { title: 'Synthesizing Findings & Affinity Maps', duration: 480 },
        ],
      },
      {
        title: 'Interactive Prototyping',
        lessons: [
          { title: 'Smart Animate & Micro-flows', duration: 540 },
          { title: 'Presenting Research to Stakeholders', duration: 430 },
        ],
      },
    ],
  },
  {
    slug: 'demo-data-science-python-sql',
    title: 'Applied Data Science with Python & SQL',
    subtitle: 'Clean, analyze, and visualize real-world datasets from scratch.',
    description:
      'Hands-on training in SQL querying, Pandas data manipulation, exploratory data analysis, and storytelling with charts.',
    categorySlug: 'data-science',
    difficulty: 'beginner',
    language: 'English',
    price: 1599,
    discountPrice: 549,
    thumbnailUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80',
    learningObjectives: [
      'Write analytical SQL queries with joins and window functions',
      'Clean and aggregate messy datasets with Pandas',
    ],
    requirements: ['Basic math and computer literacy'],
    sections: [
      {
        title: 'SQL & Data Wrangling',
        lessons: [
          { title: 'Analytical SQL Essentials', duration: 450, isPreview: true },
          { title: 'Data Cleaning with Pandas', duration: 610 },
        ],
      },
      {
        title: 'Exploratory Analysis & Charts',
        lessons: [
          { title: 'Statistical Summaries & Distributions', duration: 520 },
          { title: 'Executive Dashboards & Storytelling', duration: 470 },
        ],
      },
    ],
  },
  {
    slug: 'demo-practical-machine-learning',
    title: 'Practical Machine Learning & Scikit-Learn',
    subtitle: 'Train, evaluate, and tune supervised and unsupervised ML models.',
    description:
      'Learn regression, classification, cross-validation, feature engineering, and model evaluation with Scikit-Learn.',
    categorySlug: 'data-science',
    difficulty: 'intermediate',
    language: 'English',
    price: 1899,
    discountPrice: 649,
    thumbnailUrl: 'https://images.unsplash.com/photo-1518186285589-2f7649de83e0?w=800&q=80',
    learningObjectives: [
      'Build end-to-end Scikit-Learn pipelines without data leakage',
      'Select metrics and tune hyperparameters systematically',
    ],
    requirements: ['Basic Python and Pandas knowledge'],
    sections: [
      {
        title: 'Supervised Learning Core',
        lessons: [
          { title: 'Train/Test Splits & Cross-Validation', duration: 430, isPreview: true },
          { title: 'Linear & Tree-Based Models', duration: 620 },
        ],
      },
      {
        title: 'Feature Engineering & Evaluation',
        lessons: [
          { title: 'Pipelines, Scaling & Encoding', duration: 550 },
          { title: 'Precision, Recall & ROC-AUC', duration: 490 },
        ],
      },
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

export async function seedBuiltInCourses({
  youtubeCourses = YOUTUBE_FREE_COURSES,
  demoCourses = DEMO_PAID_COURSES,
  apiKey = env.YOUTUBE_API_KEY,
} = {}) {
  const summary = { created: 0, skipped: 0, failed: 0 };

  const categories = await ensureCategories();
  const libraryTeacher = await ensureLearnifyLibraryTeacher();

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

      const existing = await Course.findOne({ slug: entry.slug }).select('_id').lean();
      if (existing) {
        summary.skipped += 1;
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

  // 2. Seed 7 Paid Demo courses
  for (const demo of demoCourses) {
    try {
      const existing = await Course.findOne({ slug: demo.slug }).select('_id').lean();
      if (existing) {
        summary.skipped += 1;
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
        discountPrice: demo.discountPrice ?? null,
        language: demo.language || 'English',
        difficulty: demo.difficulty || 'beginner',
        learningObjectives: demo.learningObjectives || [],
        requirements: demo.requirements || [],
        thumbnail: { url: demo.thumbnailUrl || '', publicId: '' },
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
          const lData = secData.lessons[lIdx];
          await Lesson.create({
            course: course._id,
            section: section._id,
            title: lData.title,
            description: '',
            videoProvider: 'youtube',
            youtubeVideoId: 'REPLACE_ME',
            duration: lData.duration || 0,
            startSeconds: 0,
            order: lIdx + 1,
            isPreview: sIdx === 0 && lIdx === 0 ? true : Boolean(lData.isPreview),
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
    `[seedCourses] Summary -> created: ${summary.created}, skipped: ${summary.skipped}, failed: ${summary.failed}`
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

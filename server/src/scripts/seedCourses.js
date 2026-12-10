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
    subtitle: 'Build full-stack CRUD web apps with MongoDB, Express, React, and Node.js.',
    description:
      'Learn how the MERN stack works and build a full-stack CRUD application in Tamil with Express REST APIs, MongoDB integration, and a React frontend. Preview lesson in English, the rest in Tamil.',
    categorySlug: 'web-development',
    difficulty: 'intermediate',
    language: 'Tamil',
    price: 999,
    learningObjectives: [
      'Understand how MongoDB, Express, React, and Node.js work together',
      'Build and test REST APIs with Express and Postman',
      'Connect MongoDB to create, read, update, and delete items',
      'Build a React frontend and fix CORS errors when calling the API',
    ],
    sections: [
      {
        title: 'MERN Foundations & Setup',
        lessons: [
          {
            title: 'What is the MERN Stack?',
            youtubeVideoId: '98BzS5Oz5E4',
            startSeconds: 0,
            endSeconds: 425,
            duration: 425,
            sourceChannelName: 'Net Ninja',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCW5YeuERMmlnqo4oq8vwUpg',
          },
          {
            title: 'Development Environment Setup',
            youtubeVideoId: 'YSD7Lcjed4Y',
            startSeconds: 633,
            endSeconds: 854,
            duration: 221,
            sourceChannelName: 'JVL code',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCdjDPQb6Ir5hmzlbh-OBw5g',
          },
          {
            title: 'Backend & Express Setup',
            youtubeVideoId: 'YSD7Lcjed4Y',
            startSeconds: 854,
            endSeconds: 1172,
            duration: 318,
            sourceChannelName: 'JVL code',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCdjDPQb6Ir5hmzlbh-OBw5g',
          },
        ],
      },
      {
        title: 'Express APIs & MongoDB',
        lessons: [
          {
            title: 'Creating REST APIs & Postman Testing',
            youtubeVideoId: 'YSD7Lcjed4Y',
            startSeconds: 1172,
            endSeconds: 1951,
            duration: 779,
            sourceChannelName: 'JVL code',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCdjDPQb6Ir5hmzlbh-OBw5g',
          },
          {
            title: 'Connecting MongoDB & Creating Data',
            youtubeVideoId: 'YSD7Lcjed4Y',
            startSeconds: 2205,
            endSeconds: 2959,
            duration: 754,
            sourceChannelName: 'JVL code',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCdjDPQb6Ir5hmzlbh-OBw5g',
          },
          {
            title: 'Reading, Updating & Deleting in MongoDB',
            youtubeVideoId: 'YSD7Lcjed4Y',
            startSeconds: 3188,
            endSeconds: 4274,
            duration: 1086,
            sourceChannelName: 'JVL code',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCdjDPQb6Ir5hmzlbh-OBw5g',
          },
        ],
      },
      {
        title: 'React Frontend Integration',
        lessons: [
          {
            title: 'React Frontend Setup & Creating Items',
            youtubeVideoId: 'YSD7Lcjed4Y',
            startSeconds: 4274,
            endSeconds: 5545,
            duration: 1271,
            sourceChannelName: 'JVL code',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCdjDPQb6Ir5hmzlbh-OBw5g',
          },
          {
            title: 'Fixing CORS & Listing Items',
            youtubeVideoId: 'YSD7Lcjed4Y',
            startSeconds: 5545,
            endSeconds: 6499,
            duration: 954,
            sourceChannelName: 'JVL code',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCdjDPQb6Ir5hmzlbh-OBw5g',
          },
          {
            title: 'Editing, Deleting & Final Testing',
            youtubeVideoId: 'YSD7Lcjed4Y',
            startSeconds: 6499,
            endSeconds: 7955,
            duration: 1456,
            sourceChannelName: 'JVL code',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCdjDPQb6Ir5hmzlbh-OBw5g',
          },
        ],
      },
    ],
  },
  {
    slug: 'demo-react-mastery',
    title: 'React Fundamentals',
    subtitle: 'Master modern React fundamentals with functional components, state, and props.',
    description:
      'Master modern React fundamentals with functional components—from project structure and JSX rendering to event handling, state, props, and reusable UI components.',
    categorySlug: 'web-development',
    difficulty: 'beginner',
    language: 'English',
    price: 799,
    learningObjectives: [
      'Set up a React project and understand its folder structure',
      'Build functional components using fragments, lists, and conditional rendering',
      'Handle user events and manage component state cleanly',
      'Pass data and callback functions between components using props',
    ],
    sections: [
      {
        title: 'Setup & Components',
        lessons: [
          {
            title: 'Props in React',
            youtubeVideoId: 'uvEAvxWvwOs',
            startSeconds: 0,
            endSeconds: 729,
            duration: 729,
            sourceChannelName: 'Bro Code',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC4SVo0Ue36XCfOyb5Lh1viQ',
          },
          {
            title: 'Dev Environment & Project Structure',
            youtubeVideoId: 'SqcY0GlETPk',
            startSeconds: 297,
            endSeconds: 680,
            duration: 383,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
          {
            title: 'Creating React Components',
            youtubeVideoId: 'SqcY0GlETPk',
            startSeconds: 680,
            endSeconds: 1001,
            duration: 321,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
        ],
      },
      {
        title: 'Rendering & Interactivity',
        lessons: [
          {
            title: 'Fragments & Rendering Lists',
            youtubeVideoId: 'SqcY0GlETPk',
            startSeconds: 1635,
            endSeconds: 1991,
            duration: 356,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
          {
            title: 'Conditional Rendering',
            youtubeVideoId: 'SqcY0GlETPk',
            startSeconds: 1991,
            endSeconds: 2316,
            duration: 325,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
          {
            title: 'Handling Events',
            youtubeVideoId: 'SqcY0GlETPk',
            startSeconds: 2316,
            endSeconds: 2683,
            duration: 367,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
        ],
      },
      {
        title: 'State, Props & Practice',
        lessons: [
          {
            title: 'Managing State',
            youtubeVideoId: 'SqcY0GlETPk',
            startSeconds: 2683,
            endSeconds: 3044,
            duration: 361,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
          {
            title: 'Passing Data & Functions via Props',
            youtubeVideoId: 'SqcY0GlETPk',
            startSeconds: 3044,
            endSeconds: 3507,
            duration: 463,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
          {
            title: 'Building Reusable Button & Alert Components',
            youtubeVideoId: 'SqcY0GlETPk',
            startSeconds: 4034,
            endSeconds: 4804,
            duration: 770,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
        ],
      },
    ],
  },
  {
    slug: 'demo-spring-boot-for-beginners',
    title: 'Spring Boot for Beginners',
    subtitle: 'Build Java REST APIs with Spring Boot, PostgreSQL, and Spring Data JPA.',
    description:
      'Build a Spring Boot REST API from scratch with Java models, PostgreSQL in Docker, Spring Data JPA repositories, service-layer CRUD endpoints, and error handling.',
    categorySlug: 'web-development',
    difficulty: 'intermediate',
    language: 'English',
    price: 1199,
    learningObjectives: [
      'Create a Spring Boot project with Maven dependencies and REST endpoints',
      'Run PostgreSQL with Docker Compose and configure Spring Data JPA',
      'Map Java entities to database tables and create CRUD repositories',
      'Implement service-layer business logic, path variables, and error handling',
    ],
    sections: [
      {
        title: 'Setup & First API',
        lessons: [
          {
            title: 'Java Refresher',
            youtubeVideoId: 'RRubcjpTkks',
            startSeconds: 0,
            endSeconds: 840,
            duration: 840,
            sourceChannelName: 'Alex Lee',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC_fFL5jgoCOrwAVoM_fBYwA',
          },
          {
            title: 'Spring Boot Project Setup',
            youtubeVideoId: 'Cw0J6jYJtzw',
            startSeconds: 200,
            endSeconds: 432,
            duration: 232,
            sourceChannelName: 'Amigoscode',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC2KfmYEM4KCuA1ZurravgYw',
          },
          {
            title: 'First REST API Endpoint',
            youtubeVideoId: 'Cw0J6jYJtzw',
            startSeconds: 432,
            endSeconds: 678,
            duration: 246,
            sourceChannelName: 'Amigoscode',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC2KfmYEM4KCuA1ZurravgYw',
          },
        ],
      },
      {
        title: 'Database & JPA',
        lessons: [
          {
            title: 'Models & Controllers',
            youtubeVideoId: 'Cw0J6jYJtzw',
            startSeconds: 935,
            endSeconds: 1254,
            duration: 319,
            sourceChannelName: 'Amigoscode',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC2KfmYEM4KCuA1ZurravgYw',
          },
          {
            title: 'PostgreSQL Setup with Docker',
            youtubeVideoId: 'Cw0J6jYJtzw',
            startSeconds: 1802,
            endSeconds: 2023,
            duration: 221,
            sourceChannelName: 'Amigoscode',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC2KfmYEM4KCuA1ZurravgYw',
          },
          {
            title: 'Spring Data JPA & Entities',
            youtubeVideoId: 'Cw0J6jYJtzw',
            startSeconds: 2023,
            endSeconds: 2416,
            duration: 393,
            sourceChannelName: 'Amigoscode',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC2KfmYEM4KCuA1ZurravgYw',
          },
        ],
      },
      {
        title: 'Repositories & Error Handling',
        lessons: [
          {
            title: 'Mapping Entities & Repositories',
            youtubeVideoId: 'Cw0J6jYJtzw',
            startSeconds: 2699,
            endSeconds: 3138,
            duration: 439,
            sourceChannelName: 'Amigoscode',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC2KfmYEM4KCuA1ZurravgYw',
          },
          {
            title: 'Service Layer & POST Endpoints',
            youtubeVideoId: 'Cw0J6jYJtzw',
            startSeconds: 3138,
            endSeconds: 3855,
            duration: 717,
            sourceChannelName: 'Amigoscode',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC2KfmYEM4KCuA1ZurravgYw',
          },
          {
            title: 'Path Variables & Error Handling',
            youtubeVideoId: 'Cw0J6jYJtzw',
            startSeconds: 4002,
            endSeconds: 4240,
            duration: 238,
            sourceChannelName: 'Amigoscode',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC2KfmYEM4KCuA1ZurravgYw',
          },
        ],
      },
    ],
  },
  {
    slug: 'demo-machine-learning',
    title: 'Machine Learning',
    subtitle: 'Learn practical machine learning in Python with Jupyter, pandas, and scikit-learn.',
    description:
      'Learn practical machine learning in Python using Jupyter, pandas, and scikit-learn—from importing and cleaning datasets to training models, measuring accuracy, and persisting models.',
    categorySlug: 'data-science',
    difficulty: 'intermediate',
    language: 'English',
    price: 1499,
    learningObjectives: [
      'Understand core machine learning concepts and Python data science tools',
      'Import, inspect, and prepare datasets for model training',
      'Train a classification model, make predictions, and measure accuracy',
      'Persist trained models to disk and visualize a decision tree',
    ],
    sections: [
      {
        title: 'Foundations & Tools',
        lessons: [
          {
            title: 'AI, ML & Deep Learning Explained',
            youtubeVideoId: 'qYNweeDHiyU',
            startSeconds: 0,
            endSeconds: 601,
            duration: 601,
            sourceChannelName: 'IBM Technology',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCKWaEZ-_VweaEx1j62do_vQ',
          },
          {
            title: 'Machine Learning in Action',
            youtubeVideoId: '7eh4d6sabA0',
            startSeconds: 59,
            endSeconds: 345,
            duration: 286,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
          {
            title: 'Libraries & Tools Setup',
            youtubeVideoId: '7eh4d6sabA0',
            startSeconds: 345,
            endSeconds: 640,
            duration: 295,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
        ],
      },
      {
        title: 'Data Preparation',
        lessons: [
          {
            title: 'Importing a Dataset',
            youtubeVideoId: '7eh4d6sabA0',
            startSeconds: 640,
            endSeconds: 1021,
            duration: 381,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
          {
            title: 'Defining an ML Problem',
            youtubeVideoId: '7eh4d6sabA0',
            startSeconds: 1373,
            endSeconds: 1569,
            duration: 196,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
          {
            title: 'Preparing & Cleaning Data',
            youtubeVideoId: '7eh4d6sabA0',
            startSeconds: 1569,
            endSeconds: 1755,
            duration: 186,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
        ],
      },
      {
        title: 'Training, Accuracy & Persistence',
        lessons: [
          {
            title: 'Training & Predicting',
            youtubeVideoId: '7eh4d6sabA0',
            startSeconds: 1755,
            endSeconds: 2000,
            duration: 245,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
          {
            title: 'Evaluating Model Accuracy',
            youtubeVideoId: '7eh4d6sabA0',
            startSeconds: 2000,
            endSeconds: 2381,
            duration: 381,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
          {
            title: 'Saving & Visualizing Models',
            youtubeVideoId: '7eh4d6sabA0',
            startSeconds: 2381,
            endSeconds: 2983,
            duration: 602,
            sourceChannelName: 'Programming with Mosh',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCWv7vMbMWH4-V0ZXdmDpPBA',
          },
        ],
      },
    ],
  },
  {
    slug: 'demo-data-analysis-with-pandas',
    title: 'Data Analysis with Pandas',
    subtitle: 'Clean, filter, merge, and aggregate tabular datasets using Python Pandas.',
    description:
      'Master Python data analysis with Pandas—covering DataFrames, loading CSV files, indexing, filtering, merging datasets, handling missing values, and aggregating with groupby and pivot tables.',
    categorySlug: 'data-science',
    difficulty: 'beginner',
    language: 'English',
    price: 699,
    learningObjectives: [
      'Create DataFrames and load data from CSV, Excel, and Parquet files',
      'Select, slice, and filter rows and columns using .loc and .iloc',
      'Clean missing values, transform columns, and merge multiple DataFrames',
      'Summarize datasets using groupby(), pivot tables, and export results',
    ],
    sections: [
      {
        title: 'DataFrames & Loading Files',
        lessons: [
          {
            title: 'DataFrame & Series Basics',
            youtubeVideoId: 'zmdjNSmRXF4',
            startSeconds: 0,
            endSeconds: 2015,
            duration: 2015,
            sourceChannelName: 'Corey Schafer',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCCezIgC97PvUuR4_gbFUs5g',
          },
          {
            title: 'Creating DataFrames',
            youtubeVideoId: '2uvysYbKdjM',
            startSeconds: 238,
            endSeconds: 505,
            duration: 267,
            sourceChannelName: 'Keith Galli',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCq6XkhO5SZ66N04IcPbqNcw',
          },
          {
            title: 'Loading Data from CSV & Files',
            youtubeVideoId: '2uvysYbKdjM',
            startSeconds: 505,
            endSeconds: 822,
            duration: 317,
            sourceChannelName: 'Keith Galli',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCq6XkhO5SZ66N04IcPbqNcw',
          },
        ],
      },
      {
        title: 'Indexing, Filtering & Transforming',
        lessons: [
          {
            title: 'Selecting Data with .loc & .iloc',
            youtubeVideoId: '2uvysYbKdjM',
            startSeconds: 822,
            endSeconds: 1160,
            duration: 338,
            sourceChannelName: 'Keith Galli',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCq6XkhO5SZ66N04IcPbqNcw',
          },
          {
            title: 'Filtering Data',
            youtubeVideoId: '2uvysYbKdjM',
            startSeconds: 1452,
            endSeconds: 1678,
            duration: 226,
            sourceChannelName: 'Keith Galli',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCq6XkhO5SZ66N04IcPbqNcw',
          },
          {
            title: 'Adding, Modifying & Exporting Columns',
            youtubeVideoId: '2uvysYbKdjM',
            startSeconds: 2060,
            endSeconds: 2834,
            duration: 774,
            sourceChannelName: 'Keith Galli',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCq6XkhO5SZ66N04IcPbqNcw',
          },
        ],
      },
      {
        title: 'Merging, Cleaning & Grouping',
        lessons: [
          {
            title: 'Merging & Concatenating Data',
            youtubeVideoId: '2uvysYbKdjM',
            startSeconds: 3042,
            endSeconds: 3513,
            duration: 471,
            sourceChannelName: 'Keith Galli',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCq6XkhO5SZ66N04IcPbqNcw',
          },
          {
            title: 'Handling Missing Values (NaNs)',
            youtubeVideoId: '2uvysYbKdjM',
            startSeconds: 3513,
            endSeconds: 3845,
            duration: 332,
            sourceChannelName: 'Keith Galli',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCq6XkhO5SZ66N04IcPbqNcw',
          },
          {
            title: 'Grouping & Pivot Tables',
            youtubeVideoId: '2uvysYbKdjM',
            startSeconds: 3947,
            endSeconds: 4228,
            duration: 281,
            sourceChannelName: 'Keith Galli',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCq6XkhO5SZ66N04IcPbqNcw',
          },
        ],
      },
    ],
  },
  {
    slug: 'demo-design-systems',
    title: 'Design Systems',
    subtitle: 'Build scalable Figma design systems with tokens, variables, and component variants.',
    description:
      'Build a scalable Figma design system from the ground up—covering design tokens, color scales, typography, spacing variables, reusable components with variants, and publishing for teams.',
    categorySlug: 'ui-ux-design',
    difficulty: 'intermediate',
    language: 'English',
    price: 899,
    learningObjectives: [
      'Structure brand and alias design tokens in Figma',
      'Build accessible color scales, radius variables, and responsive type scales',
      'Create reusable button, input, and tab bar components with variants',
      'Publish and subscribe to a shared design system library',
    ],
    sections: [
      {
        title: 'Foundations & Tokens',
        lessons: [
          {
            title: 'Introduction to Design Systems',
            youtubeVideoId: 'YLo6g58vUm0',
            startSeconds: 0,
            endSeconds: 943,
            duration: 943,
            sourceChannelName: 'Figma',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCQsVmhSa4X-G3lHlUtejzLA',
          },
          {
            title: 'Design Tokens & Brand Collection',
            youtubeVideoId: 'opTANvl9G1g',
            startSeconds: 49,
            endSeconds: 461,
            duration: 412,
            sourceChannelName: 'UI Collective',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCBB1ZWZyf0RaKuHgpTjpcug',
          },
          {
            title: 'Color Scales',
            youtubeVideoId: 'opTANvl9G1g',
            startSeconds: 461,
            endSeconds: 697,
            duration: 236,
            sourceChannelName: 'UI Collective',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCBB1ZWZyf0RaKuHgpTjpcug',
          },
        ],
      },
      {
        title: 'Variables & Typography',
        lessons: [
          {
            title: 'Spacing, Radius & Multi-Brand Setup',
            youtubeVideoId: 'opTANvl9G1g',
            startSeconds: 1992,
            endSeconds: 2325,
            duration: 333,
            sourceChannelName: 'UI Collective',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCBB1ZWZyf0RaKuHgpTjpcug',
          },
          {
            title: 'Typography & Text Styles',
            youtubeVideoId: 'opTANvl9G1g',
            startSeconds: 3268,
            endSeconds: 4475,
            duration: 1207,
            sourceChannelName: 'UI Collective',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCBB1ZWZyf0RaKuHgpTjpcug',
          },
          {
            title: 'Button Component & Variants',
            youtubeVideoId: 'opTANvl9G1g',
            startSeconds: 4613,
            endSeconds: 5248,
            duration: 635,
            sourceChannelName: 'UI Collective',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCBB1ZWZyf0RaKuHgpTjpcug',
          },
        ],
      },
      {
        title: 'Components & Publishing',
        lessons: [
          {
            title: 'Input & Form Components',
            youtubeVideoId: 'opTANvl9G1g',
            startSeconds: 5907,
            endSeconds: 6177,
            duration: 270,
            sourceChannelName: 'UI Collective',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCBB1ZWZyf0RaKuHgpTjpcug',
          },
          {
            title: 'Navigation & Tab Bar Components',
            youtubeVideoId: 'opTANvl9G1g',
            startSeconds: 8402,
            endSeconds: 8807,
            duration: 405,
            sourceChannelName: 'UI Collective',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCBB1ZWZyf0RaKuHgpTjpcug',
          },
          {
            title: 'Publishing & Sharing a Design System',
            youtubeVideoId: 'opTANvl9G1g',
            startSeconds: 12619,
            endSeconds: 12864,
            duration: 245,
            sourceChannelName: 'UI Collective',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCBB1ZWZyf0RaKuHgpTjpcug',
          },
        ],
      },
    ],
  },
  {
    slug: 'demo-ux-research',
    title: 'UX Research',
    subtitle: 'Plan user interviews, run usability tests, and synthesize actionable UX insights.',
    description:
      'Learn practical UX research methods—from choosing the right research approach and conducting user interviews to mapping, usability testing, thematic analysis, and reporting findings.',
    categorySlug: 'ui-ux-design',
    difficulty: 'beginner',
    language: 'English',
    price: 499,
    learningObjectives: [
      'Choose the right UX research and mapping methods for each stage of a project',
      'Plan, recruit for, and conduct effective user interviews',
      'Run usability tests to uncover real user friction',
      'Analyze qualitative data and present actionable research insights',
    ],
    sections: [
      {
        title: 'Research Foundations & Interviews',
        lessons: [
          {
            title: 'What is UX Research?',
            youtubeVideoId: 'kQ_6faxhyIw',
            startSeconds: 0,
            endSeconds: 1380,
            duration: 1380,
            sourceChannelName: 'Grow with Google',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC_fyAp919RnkKmBrMXGwnUQ',
          },
          {
            title: 'Choosing a UX Research Method',
            youtubeVideoId: 'OtUWbsvCujM',
            startSeconds: 0,
            endSeconds: 280,
            duration: 280,
            sourceChannelName: 'NNgroup',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC2oCugzU6W8-h95W7eBTUEg',
          },
          {
            title: 'Conducting User Interviews',
            youtubeVideoId: '5tVbFfGDQCk',
            startSeconds: 0,
            endSeconds: 545,
            duration: 545,
            sourceChannelName: 'CareerFoundry',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCzAF54cHk1ZO82af-8E3qOQ',
          },
        ],
      },
      {
        title: 'Mapping & Usability Testing',
        lessons: [
          {
            title: 'Research Goals, Recruiting & Questions',
            youtubeVideoId: 'wF42nggeNgc',
            startSeconds: 0,
            endSeconds: 1538,
            duration: 1538,
            sourceChannelName: 'Matt Borchert',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC34_SxzRr7FOYdKfjLpVBzw',
          },
          {
            title: 'UX Mapping Methods',
            youtubeVideoId: '2YpC3R1zNdA',
            startSeconds: 0,
            endSeconds: 169,
            duration: 169,
            sourceChannelName: 'NNgroup',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC2oCugzU6W8-h95W7eBTUEg',
          },
          {
            title: 'Usability Testing Tips & Tools',
            youtubeVideoId: 'RyGFEmimwoM',
            startSeconds: 0,
            endSeconds: 917,
            duration: 917,
            sourceChannelName: 'ProjectUX',
            sourceChannelUrl: 'https://www.youtube.com/channel/UCbV1O6cKbtodllkAoQrONRw',
          },
        ],
      },
      {
        title: 'Analysis & Reporting',
        lessons: [
          {
            title: 'Thematic Analysis of Research Data',
            youtubeVideoId: 'KUZ6iGvJlGI',
            startSeconds: 0,
            endSeconds: 182,
            duration: 182,
            sourceChannelName: 'NNgroup',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC2oCugzU6W8-h95W7eBTUEg',
          },
          {
            title: 'Analyzing Data & Reporting Findings',
            youtubeVideoId: 't6mKWZ7xkeA',
            startSeconds: 0,
            endSeconds: 1782,
            duration: 1782,
            sourceChannelName: 'Matt Borchert',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC34_SxzRr7FOYdKfjLpVBzw',
          },
          {
            title: 'Maximizing User Research Insights',
            youtubeVideoId: 'bUrpQYJUvpM',
            startSeconds: 0,
            endSeconds: 1018,
            duration: 1018,
            sourceChannelName: 'NNgroup',
            sourceChannelUrl: 'https://www.youtube.com/channel/UC2oCugzU6W8-h95W7eBTUEg',
          },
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

  // 2. Seed 7 Paid Demo courses (idempotent by slug; updates metadata, sections & lessons in place)
  for (const demo of demoCourses) {
    const expectedThumbUrl = `/thumbnails/${demo.slug}.svg`;
    const expectedThumbAlt = `${demo.title} course thumbnail`;

    try {
      const existing = await Course.findOne({ slug: demo.slug })
        .select('_id title subtitle description difficulty language learningObjectives thumbnail thumbnailAlt')
        .lean();
      if (existing) {
        let courseUpdated = false;
        const objectivesChanged =
          JSON.stringify(existing.learningObjectives || []) !== JSON.stringify(demo.learningObjectives || []);

        if (
          existing.title !== demo.title ||
          (existing.subtitle || '') !== demo.subtitle ||
          (existing.description || '') !== demo.description ||
          existing.difficulty !== demo.difficulty ||
          (existing.language || 'English') !== (demo.language || 'English') ||
          objectivesChanged ||
          existing.thumbnail?.url !== expectedThumbUrl ||
          (existing.thumbnailAlt || '') !== expectedThumbAlt
        ) {
          await Course.updateOne(
            { _id: existing._id },
            {
              $set: {
                title: demo.title,
                subtitle: demo.subtitle,
                description: demo.description,
                difficulty: demo.difficulty,
                language: demo.language || 'English',
                learningObjectives: demo.learningObjectives,
                thumbnail: { url: expectedThumbUrl, publicId: '' },
                thumbnailAlt: expectedThumbAlt,
              },
            }
          );
          courseUpdated = true;
        }

        const existingSections = await Section.find({ course: existing._id }).sort({ order: 1 }).lean();
        let lessonsUpdated = false;

        for (let sIdx = 0; sIdx < demo.sections.length; sIdx += 1) {
          const secData = demo.sections[sIdx];
          let section = existingSections[sIdx];
          if (!section) {
            section = await Section.create({
              course: existing._id,
              title: secData.title,
              order: sIdx + 1,
            });
            courseUpdated = true;
          } else if (section.title !== secData.title || section.order !== sIdx + 1) {
            await Section.updateOne(
              { _id: section._id },
              { $set: { title: secData.title, order: sIdx + 1 } }
            );
            courseUpdated = true;
          }

          const existingLessons = await Lesson.find({
            course: existing._id,
            section: section._id,
          })
            .sort({ order: 1 })
            .lean();

          for (let lIdx = 0; lIdx < secData.lessons.length; lIdx += 1) {
            const lessonData = secData.lessons[lIdx];
            const isFirstPreview = sIdx === 0 && lIdx === 0;
            const existingLesson = existingLessons[lIdx];

            if (!existingLesson) {
              await Lesson.create({
                course: existing._id,
                section: section._id,
                title: lessonData.title,
                description: '',
                videoProvider: 'youtube',
                youtubeVideoId: lessonData.youtubeVideoId,
                sourceChannelName: lessonData.sourceChannelName,
                sourceChannelUrl: lessonData.sourceChannelUrl,
                duration: lessonData.duration,
                startSeconds: lessonData.startSeconds,
                endSeconds: lessonData.endSeconds,
                order: lIdx + 1,
                isPreview: isFirstPreview,
              });
              lessonsUpdated = true;
            } else if (
              existingLesson.title !== lessonData.title ||
              existingLesson.videoProvider !== 'youtube' ||
              existingLesson.youtubeVideoId !== lessonData.youtubeVideoId ||
              (existingLesson.startSeconds || 0) !== lessonData.startSeconds ||
              (existingLesson.endSeconds ?? null) !== (lessonData.endSeconds ?? null) ||
              existingLesson.duration !== lessonData.duration ||
              (existingLesson.sourceChannelName || '') !== lessonData.sourceChannelName ||
              (existingLesson.sourceChannelUrl || '') !== lessonData.sourceChannelUrl ||
              Boolean(existingLesson.isPreview) !== isFirstPreview
            ) {
              await Lesson.updateOne(
                { _id: existingLesson._id },
                {
                  $set: {
                    title: lessonData.title,
                    videoProvider: 'youtube',
                    youtubeVideoId: lessonData.youtubeVideoId,
                    startSeconds: lessonData.startSeconds,
                    endSeconds: lessonData.endSeconds,
                    duration: lessonData.duration,
                    sourceChannelName: lessonData.sourceChannelName,
                    sourceChannelUrl: lessonData.sourceChannelUrl,
                    isPreview: isFirstPreview,
                  },
                }
              );
              lessonsUpdated = true;
            }
          }
        }

        if (lessonsUpdated) {
          await recalculateCourseStats(existing._id);
          courseUpdated = true;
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
          const lessonData = secData.lessons[lIdx];
          const isFirstPreview = sIdx === 0 && lIdx === 0;
          await Lesson.create({
            course: course._id,
            section: section._id,
            title: lessonData.title,
            description: '',
            videoProvider: 'youtube',
            youtubeVideoId: lessonData.youtubeVideoId,
            sourceChannelName: lessonData.sourceChannelName,
            sourceChannelUrl: lessonData.sourceChannelUrl,
            duration: lessonData.duration,
            startSeconds: lessonData.startSeconds,
            endSeconds: lessonData.endSeconds,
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

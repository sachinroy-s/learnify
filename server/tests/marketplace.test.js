import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';

const mockCourse = {
  _id: 'course_1',
  title: 'MERN Stack Mastery',
  slug: 'mern-stack-mastery',
  status: 'published',
  price: 1999,
  discountPrice: 999,
  totalDuration: 3600,
  totalLessons: 2,
};

const mockSections = [{ _id: 'sec_1', course: 'course_1', title: 'Introduction', order: 0 }];
const mockLessons = [
  {
    _id: 'les_1',
    course: 'course_1',
    section: 'sec_1',
    title: 'Free Preview Lesson',
    duration: 300,
    order: 0,
    isPreview: true,
    videoUrl: 'https://cdn.example.com/preview.mp4',
    sourceChannelName: 'Preview Channel',
    sourceChannelUrl: 'https://www.youtube.com/@previewchannel',
  },
  {
    _id: 'les_2',
    course: 'course_1',
    section: 'sec_1',
    title: 'Paid Protected Lesson',
    duration: 600,
    order: 1,
    isPreview: false,
    videoUrl: 'https://cdn.example.com/secret-paid.mp4',
    videoProvider: 'youtube',
    youtubeVideoId: 'secret_yt_123',
    sourceChannelName: 'Secret Channel',
    sourceChannelUrl: 'https://www.youtube.com/@secretchannel',
  },
];

vi.mock('../src/modules/categories/category.model.js', () => ({
  Category: {
    countDocuments: vi.fn(async () => 3),
    find: vi.fn(() => ({
      sort: vi.fn(() => ({
        lean: vi.fn(async () => [{ _id: 'cat_1', name: 'Web Development', slug: 'web-development' }]),
        limit: vi.fn(() => ({ lean: vi.fn(async () => []) })),
      })),
    })),
    findOne: vi.fn(() => ({ select: vi.fn(() => ({ lean: vi.fn(async () => null) })) })),
  },
}));

vi.mock('../src/modules/courses/course.model.js', () => ({
  Course: {
    find: vi.fn(() => ({
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn(async () => [mockCourse]),
    })),
    countDocuments: vi.fn(async () => 1),
    findOne: vi.fn(() => ({
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn(async () => mockCourse),
    })),
  },
}));

vi.mock('../src/modules/sections/section.model.js', () => ({
  Section: {
    find: vi.fn(() => ({
      sort: vi.fn(() => ({ lean: vi.fn(async () => mockSections) })),
    })),
  },
}));

vi.mock('../src/modules/lessons/lesson.model.js', () => ({
  Lesson: {
    find: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      sort: vi.fn(() => ({ lean: vi.fn(async () => mockLessons) })),
    })),
  },
}));

vi.mock('../src/modules/reviews/review.model.js', () => ({
  Review: {
    find: vi.fn(() => ({
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      limit: vi.fn(() => ({ lean: vi.fn(async () => []) })),
    })),
  },
}));

vi.mock('../src/modules/users/user.model.js', () => ({
  User: {
    countDocuments: vi.fn(async () => 12),
    findById: vi.fn(() => ({ select: vi.fn(async () => null) })),
  },
}));

import app from '../src/app.js';

describe('Public Marketplace Endpoints', () => {
  it('GET /api/v1/categories returns active categories', async () => {
    const res = await request(app).get('/api/v1/categories');
    expect(res.status).toBe(200);
    expect(res.body.data.categories).toHaveLength(1);
  });

  it('GET /api/v1/courses returns paginated published courses', async () => {
    const res = await request(app).get('/api/v1/courses');
    expect(res.status).toBe(200);
    expect(res.body.data.courses).toHaveLength(1);
    expect(res.body.meta.total).toBe(1);
  });

  it('GET /api/v1/courses/:slug strips paid videoUrl while keeping previewVideoUrl and preview channel credit', async () => {
    const res = await request(app).get('/api/v1/courses/mern-stack-mastery');
    expect(res.status).toBe(200);
    const lessons = res.body.data.curriculum[0].lessons;
    expect(lessons[0].previewVideoUrl).toBe('https://cdn.example.com/preview.mp4');
    expect(lessons[0].sourceChannelName).toBe('Preview Channel');
    expect(lessons[0].sourceChannelUrl).toBe('https://www.youtube.com/@previewchannel');
    expect(lessons[1].previewVideoUrl).toBeUndefined();
    expect(lessons[1].videoUrl).toBeUndefined();
    expect(lessons[1].youtubeVideoId).toBeUndefined();
    expect(lessons[1].sourceChannelName).toBeUndefined();
    expect(lessons[1].sourceChannelUrl).toBeUndefined();
  });

  it('POST /api/v1/contact validates and accepts contact messages', async () => {
    const badRes = await request(app).post('/api/v1/contact').send({ name: 'A' });
    expect(badRes.status).toBe(400);

    const okRes = await request(app).post('/api/v1/contact').send({
      name: 'Nithin',
      email: 'nithin@example.com',
      subject: 'Course question',
      message: 'Hello, I have a question about Learnify.',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.success).toBe(true);
  });

  it('GET /api/stats/public and /api/v1/stats/public return public platform counts', async () => {
    const [legacyRes, v1Res] = await Promise.all([
      request(app).get('/api/stats/public'),
      request(app).get('/api/v1/stats/public'),
    ]);
    for (const res of [legacyRes, v1Res]) {
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual({
        totalPublishedCourses: 1,
        totalCategories: 3,
        totalLearners: 12,
      });
    }
  });
});

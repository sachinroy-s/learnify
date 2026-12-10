import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.js';

const STUDENT_ID = '65f2a0000000000000000001';
const NON_ENROLLED_ID = '65f2a0000000000000000002';
const COURSE_ID = '65f2b0000000000000000001';
const REAL_LESSON_ID = '65f2c0000000000000000001';
const PLACEHOLDER_LESSON_ID = '65f2c0000000000000000002';

const mockUsers = [
  { _id: STUDENT_ID, name: 'Enrolled Student', email: 's1@test.com', role: 'student', accountStatus: 'active', isActive: true },
  { _id: NON_ENROLLED_ID, name: 'Other Student', email: 's2@test.com', role: 'student', accountStatus: 'active', isActive: true },
];

const mockLessons = [
  { _id: REAL_LESSON_ID, course: COURSE_ID, title: 'Real Lesson', videoProvider: 'youtube', youtubeVideoId: 'kUMe1FH4CHE' },
  { _id: PLACEHOLDER_LESSON_ID, course: COURSE_ID, title: 'Placeholder Lesson', videoProvider: 'youtube', youtubeVideoId: 'REPLACE_ME' },
];

let mockProgressDoc = null;
let mockEnrollments = [];

function makeProgressDoc(overrides = {}) {
  return {
    student: STUDENT_ID,
    course: COURSE_ID,
    completedLessons: [],
    reachedEndLessons: [],
    completionPercentage: 0,
    completedAt: null,
    ...overrides,
    save: vi.fn(async function () {
      return this;
    }),
  };
}

vi.mock('../src/modules/users/user.model.js', () => ({
  User: {
    findById: vi.fn((id) => ({
      select: vi.fn(async () => mockUsers.find((u) => u._id === id) || null),
    })),
  },
}));

vi.mock('../src/modules/enrollments/enrollment.model.js', () => ({
  Enrollment: {
    findOne: vi.fn((query) => ({
      lean: vi.fn(async () =>
        mockEnrollments.find((e) => e.student === query.student.toString() && e.course === query.course.toString()) || null
      ),
    })),
    findOneAndUpdate: vi.fn(async () => ({})),
  },
}));

vi.mock('../src/modules/lessons/lesson.model.js', () => ({
  Lesson: {
    findOne: vi.fn((query) => ({
      lean: vi.fn(async () =>
        mockLessons.find((l) => l._id === query._id.toString() && l.course === query.course.toString()) || null
      ),
    })),
    countDocuments: vi.fn(async () => mockLessons.length),
  },
}));

vi.mock('../src/modules/progress/progress.model.js', () => ({
  Progress: {
    findOne: vi.fn((query) => {
      const result =
        mockProgressDoc &&
        mockProgressDoc.student === query.student.toString() &&
        mockProgressDoc.course === query.course.toString()
          ? mockProgressDoc
          : null;
      return {
        lean: vi.fn(async () => result),
        then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
      };
    }),
    create: vi.fn(async (data) => {
      mockProgressDoc = makeProgressDoc(data);
      return mockProgressDoc;
    }),
    findOneAndUpdate: vi.fn(async (query, update) => {
      if (!mockProgressDoc) {
        mockProgressDoc = makeProgressDoc({ student: query.student.toString(), course: query.course.toString() });
      }
      if (update?.$addToSet?.reachedEndLessons) {
        const lid = update.$addToSet.reachedEndLessons.toString();
        if (!mockProgressDoc.reachedEndLessons.some((x) => x.toString() === lid)) {
          mockProgressDoc.reachedEndLessons.push(lid);
        }
      }
      return mockProgressDoc;
    }),
  },
}));

vi.mock('../src/modules/certificates/certificate.model.js', () => ({
  Certificate: {
    findOne: vi.fn(() => ({ lean: vi.fn(async () => null) })),
    create: vi.fn(async (data) => ({ _id: 'cert_1', ...data })),
  },
}));

vi.mock('../src/modules/notifications/notification.model.js', () => ({
  Notification: { create: vi.fn(async () => ({})) },
}));

vi.mock('../src/modules/reviews/review.model.js', () => ({
  Review: {
    findOneAndUpdate: vi.fn(async (_q, update) => ({ _id: 'rev_1', ...update })),
    aggregate: vi.fn(async () => [{ _id: COURSE_ID, avg: 5, count: 1 }]),
  },
}));

vi.mock('../src/modules/courses/course.model.js', () => ({
  Course: {
    findByIdAndUpdate: vi.fn(async () => ({})),
  },
}));

const { default: app } = await import('../src/app.js');

function cookieFor(user) {
  const token = jwt.sign({ sub: user._id, role: user.role }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
  return `accessToken=${token}`;
}

describe('Lesson End-of-Video Completion & Review Lock', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProgressDoc = makeProgressDoc();
    mockEnrollments = [{ student: STUDENT_ID, course: COURSE_ID, enrollmentStatus: 'active', progress: 0 }];
  });

  it('rejects completing a lesson before reaching the end (400)', async () => {
    const res = await request(app)
      .post(`/api/v1/progress/${COURSE_ID}/complete-lesson`)
      .set('Cookie', [cookieFor(mockUsers[0])])
      .send({ lessonId: REAL_LESSON_ID });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Finish the video first');
  });

  it('allows completing a lesson after calling reached-end', async () => {
    const endRes = await request(app)
      .post(`/api/v1/progress/${COURSE_ID}/lessons/${REAL_LESSON_ID}/reached-end`)
      .set('Cookie', [cookieFor(mockUsers[0])]);
    expect(endRes.status).toBe(200);

    const completeRes = await request(app)
      .post(`/api/v1/progress/${COURSE_ID}/complete-lesson`)
      .set('Cookie', [cookieFor(mockUsers[0])])
      .send({ lessonId: REAL_LESSON_ID });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.progress.completionPercentage).toBe(50);
  });

  it('rejects placeholder lessons on reached-end and complete-lesson (400)', async () => {
    const endRes = await request(app)
      .post(`/api/v1/progress/${COURSE_ID}/lessons/${PLACEHOLDER_LESSON_ID}/reached-end`)
      .set('Cookie', [cookieFor(mockUsers[0])]);
    expect(endRes.status).toBe(400);

    const completeRes = await request(app)
      .post(`/api/v1/progress/${COURSE_ID}/complete-lesson`)
      .set('Cookie', [cookieFor(mockUsers[0])])
      .send({ lessonId: PLACEHOLDER_LESSON_ID });
    expect(completeRes.status).toBe(400);
  });

  it('blocks non-enrolled users with 403 on reached-end and complete-lesson', async () => {
    const endRes = await request(app)
      .post(`/api/v1/progress/${COURSE_ID}/lessons/${REAL_LESSON_ID}/reached-end`)
      .set('Cookie', [cookieFor(mockUsers[1])]);
    expect(endRes.status).toBe(403);

    const completeRes = await request(app)
      .post(`/api/v1/progress/${COURSE_ID}/complete-lesson`)
      .set('Cookie', [cookieFor(mockUsers[1])])
      .send({ lessonId: REAL_LESSON_ID });
    expect(completeRes.status).toBe(403);
  });

  it('locks course rating below 25% completion and allows it at >= 25%', async () => {
    mockProgressDoc.completionPercentage = 10;
    const lockedRes = await request(app)
      .post(`/api/v1/courses/${COURSE_ID}/reviews`)
      .set('Cookie', [cookieFor(mockUsers[0])])
      .send({ rating: 5, comment: 'Too early' });
    expect(lockedRes.status).toBe(400);

    mockProgressDoc.completionPercentage = 50;
    const okRes = await request(app)
      .post(`/api/v1/courses/${COURSE_ID}/reviews`)
      .set('Cookie', [cookieFor(mockUsers[0])])
      .send({ rating: 5, comment: 'Great course!' });
    expect(okRes.status).toBe(201);
  });
});

import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.js';

const mockUsers = [
  { _id: 'teacher_1', name: 'Teacher One', email: 't1@test.com', role: 'teacher', accountStatus: 'active', isActive: true },
  { _id: 'teacher_2', name: 'Teacher Two', email: 't2@test.com', role: 'teacher', accountStatus: 'active', isActive: true },
  { _id: 'student_1', name: 'Student One', email: 's1@test.com', role: 'student', accountStatus: 'active', isActive: true },
];

vi.mock('../src/modules/users/user.model.js', () => ({
  User: {
    findById: vi.fn((id) => ({
      select: vi.fn(async () => mockUsers.find((u) => u._id === id) || null),
    })),
  },
}));

vi.mock('../src/modules/courses/course.service.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    importYouTubeCourse: vi.fn(async (instructorId) => ({
      _id: 'imported_course_1',
      title: 'Imported Course',
      instructor: instructorId,
      status: 'draft',
    })),
  };
});

import app from '../src/app.js';

function cookieFor(user) {
  const token = jwt.sign({ sub: user._id, role: user.role }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
  return `accessToken=${token}`;
}

describe('POST /api/v1/courses/instructor/import-youtube rate limiting & RBAC', () => {
  it('blocks non-teacher users with 403', async () => {
    const res = await request(app)
      .post('/api/v1/courses/instructor/import-youtube')
      .set('Cookie', cookieFor(mockUsers[2]))
      .send({ url: 'https://youtu.be/kUMe1FH4CHE', category: 'cat_1' });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('allows 5 imports per minute per user and returns 429 on the 6th request without blocking another teacher', async () => {
    for (let i = 1; i <= 5; i += 1) {
      const okRes = await request(app)
        .post('/api/v1/courses/instructor/import-youtube')
        .set('Cookie', cookieFor(mockUsers[0]))
        .send({ url: 'https://youtu.be/kUMe1FH4CHE', category: 'cat_1', difficulty: 'beginner' });
      expect(okRes.status).toBe(201);
    }

    const limitedRes = await request(app)
      .post('/api/v1/courses/instructor/import-youtube')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({ url: 'https://youtu.be/kUMe1FH4CHE', category: 'cat_1', difficulty: 'beginner' });

    expect(limitedRes.status).toBe(429);
    expect(limitedRes.body.message).toBe('Too many imports, please wait a minute.');
    expect(limitedRes.body.code).toBe('YOUTUBE_IMPORT_RATE_LIMITED');

    // Separate teacher user ID has its own independent quota
    const otherTeacherRes = await request(app)
      .post('/api/v1/courses/instructor/import-youtube')
      .set('Cookie', cookieFor(mockUsers[1]))
      .send({ url: 'https://youtu.be/kUMe1FH4CHE', category: 'cat_1', difficulty: 'beginner' });

    expect(otherTeacherRes.status).toBe(201);
  });
});

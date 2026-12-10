import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.js';

const mockUsers = [
  { _id: 'inst_a', name: 'Teacher A', email: 'a@test.com', role: 'teacher', accountStatus: 'active', isActive: true },
  { _id: 'inst_b', name: 'Teacher B', email: 'b@test.com', role: 'teacher', accountStatus: 'active', isActive: true },
  { _id: 'stud_1', name: 'Student 1', email: 's@test.com', role: 'student', accountStatus: 'active', isActive: true },
  { _id: 'admin_1', name: 'Admin 1', email: 'admin@test.com', role: 'admin', accountStatus: 'active', isActive: true },
];

const mockCourses = [
  {
    _id: 'course_a',
    title: 'Course Owned By A',
    slug: 'course-owned-by-a',
    instructor: 'inst_a',
    status: 'draft',
    totalEnrollments: 2,
    save: vi.fn(async function () {
      return this;
    }),
  },
  {
    _id: 'course_b',
    title: 'Course Owned By B',
    slug: 'course-owned-by-b',
    instructor: 'inst_b',
    status: 'published',
    totalEnrollments: 10,
    save: vi.fn(async function () {
      return this;
    }),
  },
];

const mockApplications = [];

vi.mock('../src/modules/users/user.model.js', () => ({
  User: {
    findById: vi.fn((id) => ({
      select: vi.fn(async () => mockUsers.find((u) => u._id === id) || null),
    })),
  },
}));

vi.mock('../src/modules/courses/course.model.js', () => ({
  Course: {
    findById: vi.fn(async (id) => mockCourses.find((c) => c._id === id) || null),
    find: vi.fn((filter = {}) => {
      const filtered = filter.instructor
        ? mockCourses.filter((c) => c.instructor === filter.instructor)
        : mockCourses;
      return {
        populate: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        sort: vi.fn().mockReturnThis(),
        lean: vi.fn(async () => filtered),
      };
    }),
  },
}));

vi.mock('../src/modules/payments/payment.model.js', () => ({
  Payment: {
    aggregate: vi.fn(async () => [{ _id: 'course_a', earnings: 1398.6 }]),
  },
}));

vi.mock('../src/modules/sections/section.model.js', () => ({
  Section: {
    countDocuments: vi.fn(async () => 0),
  },
}));

vi.mock('../src/modules/lessons/lesson.model.js', () => ({
  Lesson: {
    countDocuments: vi.fn(async () => 0),
  },
}));

vi.mock('../src/modules/instructors/instructorApplication.model.js', () => ({
  InstructorApplication: {
    findOne: vi.fn(async ({ user }) => mockApplications.find((a) => a.user === user) || null),
    create: vi.fn(async (data) => {
      const appDoc = { _id: 'app_1', status: 'pending', ...data };
      mockApplications.push(appDoc);
      return appDoc;
    }),
  },
}));

const { Payment } = await import('../src/modules/payments/payment.model.js');
import app from '../src/app.js';

function cookieFor(user) {
  const token = jwt.sign({ sub: user._id, role: user.role }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
  return `accessToken=${token}`;
}

describe('Instructor Onboarding & Course Ownership', () => {
  beforeEach(() => {
    mockApplications.length = 0;
    mockCourses[0].status = 'draft';
  });

  it('allows a student to apply to become an instructor', async () => {
    const res = await request(app)
      .post('/api/v1/instructors/apply')
      .set('Cookie', cookieFor(mockUsers[2]))
      .send({
        headline: 'Full-Stack Developer',
        bio: 'I have 5 years of production experience building MERN apps.',
        expertise: ['React', 'Node.js'],
        experienceYears: 5,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.application.status).toBe('pending');
  });

  it('prevents Instructor B from modifying Instructor A course (403)', async () => {
    const res = await request(app)
      .patch('/api/v1/courses/course_a')
      .set('Cookie', cookieFor(mockUsers[1]))
      .send({ title: 'Hacked Course Title' });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('prevents submitting a course with 0 sections/lessons (400)', async () => {
    const res = await request(app)
      .post('/api/v1/courses/course_a/submit')
      .set('Cookie', cookieFor(mockUsers[0]));

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INCOMPLETE_CURRICULUM');
  });

  it('prevents a teacher from editing or deleting a published course (400 COURSE_LOCKED)', async () => {
    mockCourses[0].status = 'published';

    const editRes = await request(app)
      .patch('/api/v1/courses/course_a')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({ title: 'Updated Published Title' });
    expect(editRes.status).toBe(400);
    expect(editRes.body.code).toBe('COURSE_LOCKED');

    const delRes = await request(app)
      .delete('/api/v1/courses/course_a')
      .set('Cookie', cookieFor(mockUsers[0]));
    expect(delRes.status).toBe(400);
    expect(delRes.body.code).toBe('COURSE_LOCKED');
  });

  it('scopes teacher dashboard stats and earnings strictly to own courses', async () => {
    const res = await request(app)
      .get('/api/v1/instructors/dashboard')
      .set('Cookie', cookieFor(mockUsers[0]));

    expect(res.status).toBe(200);
    expect(res.body.data.stats.totalCourses).toBe(1);
    expect(res.body.data.stats.totalStudents).toBe(2);
    expect(res.body.data.stats.totalEarnings).toBe(1398.6);
    expect(res.body.data.recentCourses).toHaveLength(1);
    expect(res.body.data.recentCourses[0]._id).toBe('course_a');
    expect(res.body.data.recentCourses[0].earnings).toBe(1398.6);
    expect(Payment.aggregate).toHaveBeenCalledWith(
      expect.arrayContaining([
        { $match: { course: { $in: ['course_a'] }, paymentStatus: 'paid' } },
      ])
    );
  });

  it('blocks admin from accessing GET /api/v1/instructors/dashboard (403)', async () => {
    const res = await request(app)
      .get('/api/v1/instructors/dashboard')
      .set('Cookie', cookieFor(mockUsers[3]));
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });
});

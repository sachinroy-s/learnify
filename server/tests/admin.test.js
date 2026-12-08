import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.js';

const mockUsers = [
  { _id: 'admin_1', name: 'Admin', email: 'admin@test.com', role: 'admin', accountStatus: 'active', isActive: true },
  { _id: 'stud_1', name: 'Student', email: 'stud@test.com', role: 'student', accountStatus: 'active', isActive: true },
];

const mockApp = {
  _id: 'app_1',
  user: 'stud_1',
  headline: 'Senior Dev',
  bio: 'Teaching MERN stack.',
  status: 'pending',
  save: vi.fn(async function () {
    return this;
  }),
};

const mockCourse = {
  _id: 'course_p1',
  title: 'Pending Course',
  instructor: 'stud_1',
  status: 'pending_review',
  save: vi.fn(async function () {
    return this;
  }),
};

vi.mock('../src/modules/users/user.model.js', () => ({
  User: {
    findById: vi.fn((id) => ({
      select: vi.fn(async () => mockUsers.find((u) => u._id === id) || null),
    })),
    findByIdAndUpdate: vi.fn((id, update) => {
      const u = mockUsers.find((x) => x._id === id);
      if (u) Object.assign(u, update);
      return { select: vi.fn(async () => u || null) };
    }),
    countDocuments: vi.fn(async () => 1),
    find: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      limit: vi.fn(() => ({ lean: vi.fn(async () => []) })),
    })),
  },
}));

vi.mock('../src/modules/instructors/instructorApplication.model.js', () => ({
  InstructorApplication: {
    findById: vi.fn(async (id) => (id === 'app_1' ? mockApp : null)),
    countDocuments: vi.fn(async () => 1),
  },
}));

vi.mock('../src/modules/categories/category.model.js', () => ({
  Category: {
    find: vi.fn(() => ({
      select: vi.fn(() => ({
        lean: vi.fn(async () => [{ _id: 'cat_1', name: 'Web Development' }]),
      })),
    })),
  },
}));

const adminCoursesMockData = [
  { _id: 'c1', title: 'MERN Stack', status: 'published', category: 'cat_1', instructor: { name: 'Learnify Library' } },
  { _id: 'c2', title: 'Legacy Course', category: 'Data Science', instructor: { name: 'Sachin' } },
  { _id: 'c3', title: 'v13456', status: 'pending_review', category: 'cat_1', instructor: { name: 'sharma' } },
  { _id: 'c4', title: 'Rejected Course', status: 'rejected', category: 'cat_1', instructor: { name: 'sharma' } },
  { _id: 'c5', title: 'Unpublished Course', status: 'unpublished', category: 'cat_1', instructor: { name: 'gotham knight' } },
];

vi.mock('../src/modules/courses/course.model.js', () => ({
  Course: {
    findById: vi.fn(async (id) => (id === 'course_p1' ? mockCourse : null)),
    find: vi.fn((filter = {}) => {
      const filtered = adminCoursesMockData.filter((c) => {
        if (!filter.status) return true;
        if (filter.status.$in) return filter.status.$in.includes(c.status);
        return c.status === filter.status;
      });
      return {
        populate: vi.fn().mockReturnThis(),
        sort: vi.fn().mockReturnThis(),
        skip: vi.fn().mockReturnThis(),
        limit: vi.fn(() => ({
          lean: vi.fn(async () => filtered),
        })),
      };
    }),
    countDocuments: vi.fn(async () => adminCoursesMockData.length),
  },
}));

vi.mock('../src/modules/notifications/notification.model.js', () => ({
  Notification: { create: vi.fn(async (d) => d) },
}));

vi.mock('../src/modules/admin/auditLog.model.js', () => ({
  AuditLog: { create: vi.fn(async (d) => d) },
}));

vi.mock('../src/modules/enrollments/enrollment.model.js', () => ({
  Enrollment: { countDocuments: vi.fn(async () => 0) },
}));

vi.mock('../src/modules/payments/payment.model.js', () => ({
  Payment: {
    aggregate: vi.fn(async () => [{ _id: null, totalRevenue: 2498, platformFees: 749.4 }]),
    find: vi.fn(() => ({
      populate: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      limit: vi.fn(() => ({
        lean: vi.fn(async () => [
          {
            _id: 'pay_1',
            student: { name: 'Aarav Sharma', email: 'student@learnify.dev' },
            course: { title: 'MERN Stack', slug: 'demo-mern-stack' },
            amount: 999,
            provider: 'mock',
            paymentStatus: 'paid',
            createdAt: new Date('2026-12-04T06:00:00Z'),
          },
        ]),
      })),
    })),
  },
}));

import app from '../src/app.js';

function cookieFor(user) {
  const token = jwt.sign({ sub: user._id, role: user.role }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
  return `accessToken=${token}`;
}

describe('Admin Governance & RBAC', () => {
  it('blocks non-admin student from /api/v1/admin/stats (403)', async () => {
    const res = await request(app).get('/api/v1/admin/stats').set('Cookie', cookieFor(mockUsers[1]));
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('allows admin to approve an instructor application and promotes user role', async () => {
    const res = await request(app)
      .patch('/api/v1/admin/instructor-applications/app_1/review')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({ status: 'approved' });

    expect(res.status).toBe(200);
    expect(mockApp.status).toBe('approved');
    expect(mockUsers[1].role).toBe('teacher');
  });

  it('requires rejectionReason when admin rejects a course', async () => {
    const res = await request(app)
      .patch('/api/v1/admin/courses/course_p1/moderate')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({ status: 'rejected', rejectionReason: '' });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('REASON_REQUIRED');
  });

  it('returns admin stats totals and recentPayments for admin', async () => {
    const res = await request(app).get('/api/v1/admin/stats').set('Cookie', cookieFor(mockUsers[0]));
    expect(res.status).toBe(200);
    expect(res.body.data.stats.totalRevenue).toBe(2498);
    expect(res.body.data.stats.publishedCourses).toBe(5);
    expect(res.body.data.stats.pendingCourses).toBe(5);
    expect(res.body.data.recentPayments).toHaveLength(1);
    expect(res.body.data.recentPayments[0].amount).toBe(999);
  });

  it('GET /api/v1/admin/courses returns courses across all statuses including legacy pending_review and string categories', async () => {
    const res = await request(app).get('/api/v1/admin/courses').set('Cookie', cookieFor(mockUsers[0]));
    expect(res.status).toBe(200);
    expect(res.body.data.courses).toHaveLength(5);
    expect(res.body.data.courses[0].category).toEqual({ _id: 'cat_1', name: 'Web Development' });
    expect(res.body.data.courses[1].category).toEqual({ name: 'Data Science' });
    expect(res.body.meta.total).toBe(5);

    const pendingRes = await request(app)
      .get('/api/v1/admin/courses?status=pending')
      .set('Cookie', cookieFor(mockUsers[0]));
    expect(pendingRes.status).toBe(200);
    expect(pendingRes.body.data.courses.map((c) => c.title)).toEqual(['v13456']);
  });

  it('allows admin to change another user role and blocks changing own role', async () => {
    const selfRes = await request(app)
      .patch('/api/v1/admin/users/admin_1/role')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({ role: 'student' });
    expect(selfRes.status).toBe(400);
    expect(selfRes.body.code).toBe('SELF_ACTION_BLOCKED');

    const okRes = await request(app)
      .patch('/api/v1/admin/users/stud_1/role')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({ role: 'teacher' });
    expect(okRes.status).toBe(200);
    expect(mockUsers[1].role).toBe('teacher');
  });
});

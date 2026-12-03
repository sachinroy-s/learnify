import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';

const mockUsers = [];

function makeUserDoc(data) {
  const doc = {
    _id: data._id || `user_${mockUsers.length + 1}`,
    ...data,
    createdAt: new Date(),
    save: vi.fn(async () => doc),
  };
  return doc;
}

vi.mock('../src/modules/users/user.model.js', () => {
  const findByQuery = (query) =>
    mockUsers.find((u) => {
      if (query.email && u.email !== query.email) return false;
      if (query.emailVerificationTokenHash && u.emailVerificationTokenHash !== query.emailVerificationTokenHash)
        return false;
      if (query.passwordResetTokenHash && u.passwordResetTokenHash !== query.passwordResetTokenHash)
        return false;
      return true;
    }) || null;

  return {
    User: {
      findOne: vi.fn((query) => {
        const result = findByQuery(query);
        return {
          select: vi.fn(async () => result),
          then: (resolve) => Promise.resolve(result).then(resolve),
        };
      }),
      findById: vi.fn((id) => {
        const result = mockUsers.find((u) => u._id === id) || null;
        return {
          select: vi.fn(async () => result),
          then: (resolve) => Promise.resolve(result).then(resolve),
        };
      }),
      findByIdAndUpdate: vi.fn(async (id, update) => {
        const user = mockUsers.find((u) => u._id === id);
        if (user) Object.assign(user, update);
        return user || null;
      }),
      create: vi.fn(async (data) => {
        const doc = makeUserDoc({ accountStatus: 'active', emailVerified: false, ...data });
        mockUsers.push(doc);
        return doc;
      }),
    },
  };
});

import app from '../src/app.js';

describe('Authentication & RBAC Endpoints', () => {
  beforeEach(() => {
    mockUsers.length = 0;
  });

  it('rejects invalid role tampering (e.g. role: admin) with 400 and registers student by default', async () => {
    const tamperedRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Tamper User',
      email: 'tamper@example.com',
      password: 'Password123!',
      role: 'admin',
    });
    expect(tamperedRes.status).toBe(400);
    expect(tamperedRes.body.code).toBe('VALIDATION_ERROR');

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Nithin Student',
      email: 'nithin@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('student');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    const cookies = res.headers['set-cookie'];
    expect(cookies.some((c) => c.startsWith('accessToken=') && c.includes('HttpOnly'))).toBe(true);
    expect(cookies.some((c) => c.startsWith('refreshToken=') && c.includes('HttpOnly'))).toBe(true);
  });

  it('allows registering as a teacher directly', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'New Teacher',
      email: 'teacher.signup@example.com',
      password: 'Password123!',
      role: 'teacher',
      headline: 'Cloud Architect',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('teacher');
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'First User',
      email: 'dup@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Second User',
      email: 'dup@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('EMAIL_EXISTS');
  });

  it('logs in with valid credentials and authenticates /auth/me via cookie', async () => {
    const passwordHash = await bcrypt.hash('Secret123!', 10);
    mockUsers.push(
      makeUserDoc({
        _id: 'u_login_1',
        name: 'Aarav',
        email: 'aarav@example.com',
        passwordHash,
        role: 'student',
        accountStatus: 'active',
        emailVerified: true,
      })
    );

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'aarav@example.com',
      password: 'Secret123!',
    });

    expect(loginRes.status).toBe(200);
    const cookies = loginRes.headers['set-cookie'];

    const meRes = await request(app).get('/api/v1/auth/me').set('Cookie', cookies);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('aarav@example.com');
  });

  it('rejects invalid credentials with 401 and blocks unauthenticated /auth/me', async () => {
    const passwordHash = await bcrypt.hash('Secret123!', 10);
    mockUsers.push(
      makeUserDoc({
        _id: 'u_login_2',
        name: 'Aarav',
        email: 'wrong@example.com',
        passwordHash,
        role: 'student',
        accountStatus: 'active',
      })
    );

    const badLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'wrong@example.com',
      password: 'WrongPassword',
    });
    expect(badLogin.status).toBe(401);

    const unauthMe = await request(app).get('/api/v1/auth/me');
    expect(unauthMe.status).toBe(401);
  });

  it('logs out and clears refreshTokenHash', async () => {
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/register').send({
      name: 'Logout User',
      email: 'logout@example.com',
      password: 'Password123!',
    });

    const logoutRes = await agent.post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);
    expect(mockUsers[0].refreshTokenHash).toBeNull();
  });

  it('supports dev-login in dev/test and blocks it in production', async () => {
    mockUsers.push(
      makeUserDoc({
        _id: 'dev_teacher',
        name: 'Priya Nair',
        email: 'teacher@learnify.dev',
        role: 'teacher',
        accountStatus: 'active',
        isActive: true,
      })
    );

    const devRes = await request(app).post('/api/v1/auth/dev-login').send({ role: 'teacher' });
    expect(devRes.status).toBe(200);
    expect(devRes.body.data.user.role).toBe('teacher');

    const { env } = await import('../src/config/env.js');
    const prev = env.NODE_ENV;
    env.NODE_ENV = 'production';
    const prodRes = await request(app).post('/api/v1/auth/dev-login').send({ role: 'teacher' });
    env.NODE_ENV = prev;
    expect(prodRes.status).toBe(403);
  });
});

import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.js';

const STUDENT_1_ID = '65f1a0000000000000000001';
const STUDENT_2_ID = '65f1a0000000000000000002';
const ADMIN_ID = '65f1a0000000000000000003';
const CERT_ID = '65f1b0000000000000000001';
const PAID_PAYMENT_ID = '65f1c0000000000000000001';
const UNPAID_PAYMENT_ID = '65f1c0000000000000000002';

const mockUsers = [
  { _id: STUDENT_1_ID, name: 'Student One', email: 's1@test.com', role: 'student', accountStatus: 'active', isActive: true },
  { _id: STUDENT_2_ID, name: 'Student Two', email: 's2@test.com', role: 'student', accountStatus: 'active', isActive: true },
  { _id: ADMIN_ID, name: 'Admin One', email: 'a1@test.com', role: 'admin', accountStatus: 'active', isActive: true },
];

const mockCertificates = [
  {
    _id: CERT_ID,
    certificateNumber: 'LRN-TEST-001',
    student: { _id: STUDENT_1_ID, name: 'Student One', email: 's1@test.com' },
    course: {
      _id: '65f1d0000000000000000001',
      title: 'MERN Stack Mastery',
      slug: 'mern-stack-mastery',
      totalDuration: 3600,
      isExternal: false,
      sourceChannelName: '',
      instructor: { _id: '65f1e0000000000000000001', name: 'Priya Nair' },
    },
    issuedAt: new Date('2026-12-01T10:00:00Z'),
  },
];

const mockPayments = [
  {
    _id: PAID_PAYMENT_ID,
    student: { _id: STUDENT_1_ID, name: 'Student One', email: 's1@test.com' },
    course: { _id: '65f1d0000000000000000001', title: 'MERN Stack Mastery', slug: 'mern-stack-mastery' },
    amount: 999,
    provider: 'mock',
    providerOrderId: 'mock_order_123',
    paymentStatus: 'paid',
    createdAt: new Date('2026-12-01T09:00:00Z'),
  },
  {
    _id: UNPAID_PAYMENT_ID,
    student: { _id: STUDENT_1_ID, name: 'Student One', email: 's1@test.com' },
    course: { _id: '65f1d0000000000000000001', title: 'MERN Stack Mastery', slug: 'mern-stack-mastery' },
    amount: 999,
    provider: 'mock',
    providerOrderId: 'mock_order_unpaid',
    paymentStatus: 'created',
    createdAt: new Date('2026-12-01T09:05:00Z'),
  },
];

vi.mock('../src/modules/users/user.model.js', () => ({
  User: {
    findById: vi.fn((id) => ({
      select: vi.fn(async () => mockUsers.find((u) => u._id === id) || null),
    })),
  },
}));

vi.mock('../src/modules/certificates/certificate.model.js', () => ({
  Certificate: {
    findOne: vi.fn((query) => ({
      populate: vi.fn((arg1) => ({
        populate: vi.fn(() => ({
          lean: vi.fn(async () => {
            const cert = mockCertificates.find((c) => c.certificateNumber === query.certificateNumber);
            if (!cert) return null;
            // Respect field selection on public verify ('name' only, never email)
            return {
              ...cert,
              student: arg1 === 'student' ? { _id: cert.student._id, name: cert.student.name } : cert.student,
            };
          }),
        })),
      })),
    })),
    findById: vi.fn((id) => ({
      populate: vi.fn(() => ({
        populate: vi.fn(() => ({
          lean: vi.fn(async () => mockCertificates.find((c) => c._id === id) || null),
        })),
      })),
    })),
  },
}));

vi.mock('../src/modules/payments/payment.model.js', () => ({
  Payment: {
    findById: vi.fn((id) => ({
      populate: vi.fn(() => ({
        populate: vi.fn(() => ({
          lean: vi.fn(async () => mockPayments.find((p) => p._id === id) || null),
        })),
      })),
    })),
  },
}));

const { default: app } = await import('../src/app.js');

function cookieFor(user) {
  const token = jwt.sign({ sub: user._id, role: user.role }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
  return `accessToken=${token}`;
}

describe('Certificate & Receipt PDF Endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows owner and admin to download certificate PDF, blocks other student (403) and guest (401)', async () => {
    const guestRes = await request(app).get(`/api/v1/certificates/${CERT_ID}/download`);
    expect(guestRes.status).toBe(401);

    const otherRes = await request(app)
      .get(`/api/v1/certificates/${CERT_ID}/download`)
      .set('Cookie', [cookieFor(mockUsers[1])]);
    expect(otherRes.status).toBe(403);

    const ownerRes = await request(app)
      .get(`/api/v1/certificates/${CERT_ID}/download`)
      .set('Cookie', [cookieFor(mockUsers[0])]);
    expect(ownerRes.status).toBe(200);
    expect(ownerRes.headers['content-type']).toContain('application/pdf');
    expect(ownerRes.body.toString('utf8', 0, 5)).toBe('%PDF-');

    const adminRes = await request(app)
      .get(`/api/v1/certificates/${CERT_ID}/download`)
      .set('Cookie', [cookieFor(mockUsers[2])]);
    expect(adminRes.status).toBe(200);
    expect(adminRes.headers['content-type']).toContain('application/pdf');
  });

  it('verifies certificate publicly without exposing student email', async () => {
    const res = await request(app).get('/api/v1/certificates/verify/LRN-TEST-001');
    expect(res.status).toBe(200);
    expect(res.body.data.certificate.student.name).toBe('Student One');
    expect(res.body.data.certificate.student.email).toBeUndefined();
    expect(res.body.data.certificate.course.title).toBe('MERN Stack Mastery');
  });

  it('allows owner to download receipt PDF only for paid payments, blocks other student (403) and guest (401)', async () => {
    const guestRes = await request(app).get(`/api/v1/payments/${PAID_PAYMENT_ID}/receipt`);
    expect(guestRes.status).toBe(401);

    const otherRes = await request(app)
      .get(`/api/v1/payments/${PAID_PAYMENT_ID}/receipt`)
      .set('Cookie', [cookieFor(mockUsers[1])]);
    expect(otherRes.status).toBe(403);

    const unpaidRes = await request(app)
      .get(`/api/v1/payments/${UNPAID_PAYMENT_ID}/receipt`)
      .set('Cookie', [cookieFor(mockUsers[0])]);
    expect(unpaidRes.status).toBe(400);

    const ownerRes = await request(app)
      .get(`/api/v1/payments/${PAID_PAYMENT_ID}/receipt`)
      .set('Cookie', [cookieFor(mockUsers[0])]);
    expect(ownerRes.status).toBe(200);
    expect(ownerRes.headers['content-type']).toContain('application/pdf');
    expect(ownerRes.body.toString('utf8', 0, 5)).toBe('%PDF-');
  });
});

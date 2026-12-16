import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.js';

const mockUsers = [
  { _id: 'stud_1', name: 'Student One', email: 's1@test.com', role: 'student', accountStatus: 'active', isActive: true },
  { _id: 'admin_1', name: 'Admin One', email: 'a1@test.com', role: 'admin', accountStatus: 'active', isActive: true },
  { _id: 'teacher_1', name: 'Teacher One', email: 't1@test.com', role: 'teacher', accountStatus: 'active', isActive: true },
];

const mockCourses = [
  { _id: 'free_1', title: 'Free Course', instructor: 'teacher_1', status: 'published', price: 0, discountPrice: null },
  { _id: 'paid_1', title: 'Paid Course', instructor: 'teacher_1', status: 'published', price: 1000, discountPrice: null },
  { _id: 'draft_1', title: 'Draft Course', instructor: 'teacher_1', status: 'draft', price: 500, discountPrice: null },
];

const mockLessons = [
  { _id: 'les_paid', course: 'paid_1', title: 'Paid Lesson', isPreview: false, videoUrl: 'https://cdn/paid.mp4' },
  { _id: 'les_prev', course: 'paid_1', title: 'Preview Lesson', isPreview: true, videoUrl: 'https://cdn/prev.mp4' },
];

const mockEnrollments = [];
const mockPayments = [];

function makePaymentDoc(data) {
  const doc = {
    _id: data._id || `pay_${mockPayments.length + 1}`,
    ...data,
    save: vi.fn(async function () {
      return this;
    }),
  };
  return doc;
}

vi.mock('../src/modules/users/user.model.js', () => ({
  User: {
    findById: vi.fn((id) => ({
      select: vi.fn(async () => mockUsers.find((u) => u._id === id) || null),
    })),
  },
}));

vi.mock('../src/modules/courses/course.model.js', () => ({
  Course: {
    findById: vi.fn((id) => ({
      lean: vi.fn(async () => mockCourses.find((c) => c._id === id) || null),
    })),
    findByIdAndUpdate: vi.fn(async () => ({})),
  },
}));

vi.mock('../src/modules/lessons/lesson.model.js', () => ({
  Lesson: {
    findById: vi.fn((id) => ({
      lean: vi.fn(async () => mockLessons.find((l) => l._id === id) || null),
    })),
  },
}));

vi.mock('../src/modules/enrollments/enrollment.model.js', () => ({
  Enrollment: {
    findOne: vi.fn((query) => {
      const found =
        mockEnrollments.find((e) => e.student === query.student && e.course === query.course) || null;
      return {
        lean: vi.fn(async () => found),
        then: (resolve) => Promise.resolve(found).then(resolve),
      };
    }),
    create: vi.fn(async (data) => {
      const doc = { _id: `enr_${mockEnrollments.length + 1}`, ...data };
      mockEnrollments.push(doc);
      return doc;
    }),
  },
}));

vi.mock('../src/modules/progress/progress.model.js', () => ({
  Progress: { updateOne: vi.fn(async () => ({})) },
}));

vi.mock('../src/modules/notifications/notification.model.js', () => ({
  Notification: { create: vi.fn(async (d) => d) },
}));

vi.mock('../src/config/razorpay.js', () => ({
  isRazorpayConfigured: vi.fn(() => true),
  getRazorpay: vi.fn(() => ({
    orders: {
      create: vi.fn(async ({ amount, currency }) => ({
        id: 'order_mock_rzp_1',
        amount,
        currency,
      })),
    },
  })),
}));

vi.mock('../src/modules/payments/payment.model.js', () => ({
  Payment: {
    create: vi.fn(async (data) => {
      const doc = makePaymentDoc(data);
      mockPayments.push(doc);
      return doc;
    }),
    findById: vi.fn(async (id) => mockPayments.find((p) => p._id === id) || null),
    findOne: vi.fn(async ({ providerOrderId }) =>
      mockPayments.find((p) => p.providerOrderId === providerOrderId) || null
    ),
    findOneAndUpdate: vi.fn(async (filter, update) => {
      const doc = mockPayments.find(
        (p) =>
          p.providerOrderId === filter.providerOrderId &&
          (!filter.paymentStatus || p.paymentStatus === filter.paymentStatus)
      );
      if (doc && update) Object.assign(doc, update);
      return doc || null;
    }),
  },
}));

import app from '../src/app.js';

function cookieFor(user) {
  const token = jwt.sign({ sub: user._id, role: user.role }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
  return `accessToken=${token}`;
}

describe('Student Enrollment, Mock Checkout, Protected Playback & Razorpay Payments', () => {
  beforeEach(() => {
    mockEnrollments.length = 0;
    mockPayments.length = 0;
    mockPayments.push(
      makePaymentDoc({
        _id: 'pay_rzp_1',
        student: 'stud_1',
        course: 'paid_1',
        amount: 1000,
        provider: 'razorpay',
        providerOrderId: 'order_test_123',
        paymentStatus: 'created',
      })
    );
  });

  it('prevents duplicate free course enrollment (409)', async () => {
    const first = await request(app)
      .post('/api/v1/enrollments/free')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({ courseId: 'free_1' });
    expect(first.status).toBe(201);

    const dup = await request(app)
      .post('/api/v1/enrollments/free')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({ courseId: 'free_1' });
    expect(dup.status).toBe(409);
    expect(dup.body.code).toBe('ALREADY_ENROLLED');
  });

  it('rejects paid course enrollment via /enrollments/free (400 PAYMENT_REQUIRED)', async () => {
    const res = await request(app)
      .post('/api/v1/enrollments/free')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({ courseId: 'paid_1' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('PAYMENT_REQUIRED');
  });

  it('creates mock checkout, confirms once, and makes double-confirm idempotent', async () => {
    const checkout = await request(app)
      .post('/api/v1/payments/checkout')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({ courseId: 'paid_1', amount: 1 }); // tampered amount ignored

    expect(checkout.status).toBe(201);
    expect(checkout.body.data.provider).toBe('mock');
    expect(checkout.body.data.amount).toBe(1000);
    const paymentId = checkout.body.data.paymentId;

    const confirm1 = await request(app)
      .post('/api/v1/payments/checkout/confirm')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({ paymentId });
    expect(confirm1.status).toBe(200);
    expect(confirm1.body.data.alreadyFulfilled).toBe(false);
    expect(confirm1.body.data.payment.paymentStatus).toBe('paid');
    expect(confirm1.body.data.payment.platformFee).toBe(300);
    expect(confirm1.body.data.payment.instructorEarnings).toBe(700);
    expect(mockEnrollments).toHaveLength(1);

    const confirm2 = await request(app)
      .post('/api/v1/payments/checkout/confirm')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({ paymentId });
    expect(confirm2.status).toBe(200);
    expect(confirm2.body.data.alreadyFulfilled).toBe(true);
    expect(mockEnrollments).toHaveLength(1);
  });

  it('blocks teacher from buying or enrolling in their own course (403)', async () => {
    const freeSelf = await request(app)
      .post('/api/v1/enrollments/free')
      .set('Cookie', cookieFor(mockUsers[2]))
      .send({ courseId: 'free_1' });
    expect(freeSelf.status).toBe(403);

    const buySelf = await request(app)
      .post('/api/v1/payments/checkout')
      .set('Cookie', cookieFor(mockUsers[2]))
      .send({ courseId: 'paid_1' });
    expect(buySelf.status).toBe(403);
  });

  it('blocks admin from enrolling or buying courses (403)', async () => {
    const freeAdmin = await request(app)
      .post('/api/v1/enrollments/free')
      .set('Cookie', cookieFor(mockUsers[1]))
      .send({ courseId: 'free_1' });
    expect(freeAdmin.status).toBe(403);

    const buyAdmin = await request(app)
      .post('/api/v1/payments/checkout')
      .set('Cookie', cookieFor(mockUsers[1]))
      .send({ courseId: 'paid_1' });
    expect(buyAdmin.status).toBe(403);
  });

  it('blocks non-enrolled user from paid lesson playback (403) but allows preview lesson', async () => {
    const denied = await request(app)
      .get('/api/v1/lessons/les_paid/play')
      .set('Cookie', cookieFor(mockUsers[0]));
    expect(denied.status).toBe(403);
    expect(denied.body.code).toBe('NOT_ENROLLED');

    const preview = await request(app).get('/api/v1/lessons/les_prev/play');
    expect(preview.status).toBe(200);
    expect(preview.body.data.lesson.playbackUrl).toBe('https://cdn/prev.mp4');
  });

  it('rejects tampered Razorpay signature (400) and fulfills valid signature idempotently', async () => {
    const bad = await request(app)
      .post('/api/v1/payments/verify')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({
        razorpay_order_id: 'order_test_123',
        razorpay_payment_id: 'pay_test_456',
        razorpay_signature: 'tampered_sig',
      });
    expect(bad.status).toBe(400);
    expect(bad.body.code).toBe('INVALID_SIGNATURE');

    mockPayments[0].paymentStatus = 'created';
    const validSig = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update('order_test_123|pay_test_456')
      .digest('hex');

    const ok = await request(app)
      .post('/api/v1/payments/verify')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({
        razorpay_order_id: 'order_test_123',
        razorpay_payment_id: 'pay_test_456',
        razorpay_signature: validSig,
      });
    expect(ok.status).toBe(200);
    expect(mockPayments[0].paymentStatus).toBe('paid');
    expect(mockPayments[0].instructorEarnings).toBe(700);
    expect(mockEnrollments).toHaveLength(1);
  });

  it('rejects /razorpay/order for free, unpublished, own, teacher, admin, and already-enrolled requests', async () => {
    const prevProvider = env.PAYMENT_PROVIDER;
    env.PAYMENT_PROVIDER = 'razorpay';
    try {
      const freeRes = await request(app)
        .post('/api/v1/payments/razorpay/order')
        .set('Cookie', cookieFor(mockUsers[0]))
        .send({ courseId: 'free_1' });
      expect(freeRes.status).toBe(400);

      const draftRes = await request(app)
        .post('/api/v1/payments/razorpay/order')
        .set('Cookie', cookieFor(mockUsers[0]))
        .send({ courseId: 'draft_1' });
      expect(draftRes.status).toBe(404);

      const teacherRes = await request(app)
        .post('/api/v1/payments/razorpay/order')
        .set('Cookie', cookieFor(mockUsers[2]))
        .send({ courseId: 'paid_1' });
      expect(teacherRes.status).toBe(403);

      const adminRes = await request(app)
        .post('/api/v1/payments/razorpay/order')
        .set('Cookie', cookieFor(mockUsers[1]))
        .send({ courseId: 'paid_1' });
      expect(adminRes.status).toBe(403);

      mockEnrollments.push({ student: 'stud_1', course: 'paid_1', enrollmentStatus: 'active' });
      const enrolledRes = await request(app)
        .post('/api/v1/payments/razorpay/order')
        .set('Cookie', cookieFor(mockUsers[0]))
        .send({ courseId: 'paid_1' });
      expect(enrolledRes.status).toBe(409);
    } finally {
      env.PAYMENT_PROVIDER = prevProvider;
    }
  });

  it('rejects wrong-length signature cleanly and makes double /razorpay/verify idempotent', async () => {
    const wrongLen = await request(app)
      .post('/api/v1/payments/razorpay/verify')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({
        razorpay_order_id: 'order_test_123',
        razorpay_payment_id: 'pay_test_456',
        razorpay_signature: 'short',
      });
    expect(wrongLen.status).toBe(400);
    expect(wrongLen.body.code).toBe('INVALID_SIGNATURE');

    mockPayments[0].paymentStatus = 'created';
    const validSig = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update('order_test_123|pay_test_456')
      .digest('hex');

    const v1 = await request(app)
      .post('/api/v1/payments/razorpay/verify')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({
        razorpay_order_id: 'order_test_123',
        razorpay_payment_id: 'pay_test_456',
        razorpay_signature: validSig,
      });
    expect(v1.status).toBe(200);
    expect(v1.body.data.alreadyFulfilled).toBe(false);
    expect(mockEnrollments).toHaveLength(1);

    const v2 = await request(app)
      .post('/api/v1/payments/razorpay/verify')
      .set('Cookie', cookieFor(mockUsers[0]))
      .send({
        razorpay_order_id: 'order_test_123',
        razorpay_payment_id: 'pay_test_456',
        razorpay_signature: validSig,
      });
    expect(v2.status).toBe(200);
    expect(v2.body.data.alreadyFulfilled).toBe(true);
    expect(mockEnrollments).toHaveLength(1);
  });

  it('rejects bad webhook signature with 400, fulfills order.paid once, and ignores unknown orders', async () => {
    const prevWebhookSecret = env.RAZORPAY_WEBHOOK_SECRET;
    env.RAZORPAY_WEBHOOK_SECRET = 'whsec_test_secret_123';
    try {
      const badWebhook = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('x-razorpay-signature', 'bad_signature')
        .send(JSON.stringify({ event: 'order.paid', payload: { order: { entity: { id: 'order_test_123' } } } }));
      expect(badWebhook.status).toBe(400);
      expect(badWebhook.body.code).toBe('INVALID_WEBHOOK_SIGNATURE');

      mockPayments[0].paymentStatus = 'created';
      const orderPaidBody = JSON.stringify({
        event: 'order.paid',
        payload: {
          order: { entity: { id: 'order_test_123' } },
          payment: { entity: { id: 'pay_webhook_1', order_id: 'order_test_123' } },
        },
      });
      const validWebhookSig = crypto
        .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
        .update(orderPaidBody)
        .digest('hex');

      const okWebhook = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('x-razorpay-signature', validWebhookSig)
        .send(orderPaidBody);
      expect(okWebhook.status).toBe(200);
      expect(mockPayments[0].paymentStatus).toBe('paid');
      expect(mockEnrollments).toHaveLength(1);

      const unknownBody = JSON.stringify({
        event: 'order.paid',
        payload: { order: { entity: { id: 'order_unknown_999' } } },
      });
      const unknownSig = crypto
        .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
        .update(unknownBody)
        .digest('hex');
      const unknownRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('x-razorpay-signature', unknownSig)
        .send(unknownBody);
      expect(unknownRes.status).toBe(200);
      expect(mockEnrollments).toHaveLength(1);
    } finally {
      env.RAZORPAY_WEBHOOK_SECRET = prevWebhookSecret;
    }
  });
});

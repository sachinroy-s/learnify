import crypto from 'crypto';
import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { getRazorpay, isRazorpayConfigured } from '../../config/razorpay.js';
import { AppError } from '../../middleware/error.middleware.js';
import { Course } from '../courses/course.model.js';
import { getEffectivePrice } from '../../utils/pricing.js';
import { activateEnrollment } from '../enrollments/enrollment.service.js';
import { Enrollment } from '../enrollments/enrollment.model.js';
import { Payment } from './payment.model.js';

const PLATFORM_COMMISSION_RATE = 0.3;

function safeTimingEqual(expected, actual) {
  if (typeof expected !== 'string' || typeof actual !== 'string' || !expected || !actual) {
    return false;
  }
  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(actual, 'utf8');
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function verifyRazorpaySignature(orderId, paymentId, signature, secret = env.RAZORPAY_KEY_SECRET) {
  if (!secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  return safeTimingEqual(expected, signature);
}

async function validatePaidPurchase(studentId, courseId, userRole) {
  if (userRole === 'admin') {
    throw new AppError('Administrators cannot purchase courses', 403, 'FORBIDDEN');
  }

  const course = await Course.findById(courseId).lean();
  if (!course || course.status !== 'published') {
    throw new AppError('Course not found or unavailable', 404, 'COURSE_NOT_FOUND');
  }

  if (course.instructor && course.instructor.toString() === studentId.toString()) {
    throw new AppError('Teachers cannot purchase their own course', 403, 'SELF_PURCHASE_FORBIDDEN');
  }

  const existingEnrollment = await Enrollment.findOne({ student: studentId, course: courseId }).lean();
  if (existingEnrollment) {
    throw new AppError('You are already enrolled in this course', 409, 'ALREADY_ENROLLED');
  }

  const finalPrice = getEffectivePrice(course);

  if (finalPrice <= 0) {
    throw new AppError('This course is free; use free enrollment', 400, 'COURSE_IS_FREE');
  }

  return { course, finalPrice };
}

export async function createPaymentOrder(studentId, courseId, userRole = 'student') {
  const { course, finalPrice } = await validatePaidPurchase(studentId, courseId, userRole);

  if (env.PAYMENT_PROVIDER === 'mock') {
    return createMockCheckoutOrder(studentId, course, finalPrice);
  }

  if (!isRazorpayConfigured()) {
    throw new AppError('Razorpay is not configured on the server', 503, 'PAYMENT_NOT_CONFIGURED');
  }

  const razorpay = getRazorpay();
  const order = await razorpay.orders.create({
    amount: Math.round(finalPrice * 100),
    currency: 'INR',
    receipt: `rcpt_${courseId.toString().slice(-8)}_${Date.now()}`,
  });

  const payment = await Payment.create({
    student: studentId,
    course: courseId,
    amount: finalPrice,
    currency: 'INR',
    provider: 'razorpay',
    providerOrderId: order.id,
    paymentStatus: 'created',
  });

  return {
    provider: 'razorpay',
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: env.RAZORPAY_KEY_ID,
    paymentId: payment._id,
    courseTitle: course.title,
  };
}

async function createMockCheckoutOrder(studentId, course, finalPrice) {
  const mockOrderId = `mock_order_${crypto.randomBytes(8).toString('hex')}`;
  const payment = await Payment.create({
    student: studentId,
    course: course._id,
    amount: finalPrice,
    currency: 'INR',
    provider: 'mock',
    providerOrderId: mockOrderId,
    paymentStatus: 'created',
  });

  return {
    provider: 'mock',
    paymentId: payment._id,
    orderId: mockOrderId,
    amount: finalPrice,
    currency: 'INR',
    courseTitle: course.title,
  };
}

export async function startCheckout(studentId, courseId, userRole = 'student') {
  const { course, finalPrice } = await validatePaidPurchase(studentId, courseId, userRole);
  if (env.PAYMENT_PROVIDER === 'razorpay') {
    return createPaymentOrder(studentId, courseId, userRole);
  }
  return createMockCheckoutOrder(studentId, course, finalPrice);
}

/**
 * Idempotently fulfill a paid order and grant course enrollment via enrollment.service.
 */
export async function fulfillPayment({ orderId, paymentId, signature = '' }) {
  const payment = await Payment.findOne({ providerOrderId: orderId });
  if (!payment) {
    throw new AppError('Payment order not found', 404, 'PAYMENT_NOT_FOUND');
  }

  if (payment.paymentStatus === 'paid') {
    const existingEnrollment = await Enrollment.findOne({
      student: payment.student,
      course: payment.course,
    }).lean();
    return { payment, enrollment: existingEnrollment, alreadyFulfilled: true };
  }

  const platformFee = Math.round(payment.amount * PLATFORM_COMMISSION_RATE * 100) / 100;
  const instructorEarnings = Math.round((payment.amount - platformFee) * 100) / 100;

  payment.paymentStatus = 'paid';
  payment.providerPaymentId = paymentId;
  if (signature) payment.providerSignature = signature;
  payment.platformFee = platformFee;
  payment.instructorEarnings = instructorEarnings;
  await payment.save();

  const { enrollment } = await activateEnrollment({
    studentId: payment.student,
    courseId: payment.course,
    paymentId: payment._id,
  });

  return { payment, enrollment, alreadyFulfilled: false };
}

export async function confirmMockCheckout(studentId, paymentId) {
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new AppError('Payment record not found', 404, 'PAYMENT_NOT_FOUND');
  }
  if (payment.student.toString() !== studentId.toString()) {
    throw new AppError('You do not own this payment', 403, 'FORBIDDEN');
  }
  if (payment.provider !== 'mock') {
    throw new AppError('Only mock payments can be confirmed via this endpoint', 400, 'INVALID_PROVIDER');
  }

  return fulfillPayment({
    orderId: payment.providerOrderId,
    paymentId: payment.providerPaymentId || `mock_pay_${crypto.randomBytes(6).toString('hex')}`,
  });
}

export async function verifyAndFulfillPayment(studentId, { razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  const payment = await Payment.findOne({ providerOrderId: razorpay_order_id });
  if (!payment) {
    throw new AppError('Payment order not found', 404, 'PAYMENT_NOT_FOUND');
  }
  if (payment.student.toString() !== studentId.toString()) {
    throw new AppError('Unauthorized payment verification', 403, 'FORBIDDEN');
  }

  const isValid = verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
  if (!isValid) {
    payment.paymentStatus = 'failed';
    payment.failureReason = 'Invalid Razorpay signature';
    await payment.save();
    throw new AppError('Payment signature verification failed', 400, 'INVALID_SIGNATURE');
  }

  return fulfillPayment({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });
}

export async function handleRazorpayWebhook(rawBody, signatureHeader) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) {
    throw new AppError('Webhook secret not configured', 503, 'WEBHOOK_NOT_CONFIGURED');
  }

  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  if (!safeTimingEqual(expected, signatureHeader)) {
    throw new AppError('Invalid webhook signature', 400, 'INVALID_WEBHOOK_SIGNATURE');
  }

  const event = JSON.parse(rawBody.toString('utf8'));
  const paymentEntity = event?.payload?.payment?.entity;
  const orderEntity = event?.payload?.order?.entity;

  if (event.event === 'payment.captured' || event.event === 'order.paid') {
    const orderId = orderEntity?.id || paymentEntity?.order_id;
    if (!orderId) return;
    const existingPayment = await Payment.findOne({ providerOrderId: orderId });
    if (!existingPayment) return;
    await fulfillPayment({
      orderId,
      paymentId: paymentEntity?.id || `rzp_order_${orderId}`,
    });
  } else if (event.event === 'payment.failed' && paymentEntity?.order_id) {
    await Payment.findOneAndUpdate(
      { providerOrderId: paymentEntity.order_id, paymentStatus: 'created' },
      { paymentStatus: 'failed', failureReason: paymentEntity.error_description || 'Payment failed' }
    );
  }
}

export async function listStudentPayments(studentId) {
  return Payment.find({ student: studentId })
    .populate('course', 'title slug thumbnail')
    .sort({ createdAt: -1 })
    .lean();
}

export async function getReceiptPdfForPayment(paymentId, requestingUser) {
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw new AppError('Invalid payment ID', 400, 'INVALID_ID');
  }

  const payment = await Payment.findById(paymentId)
    .populate('student', 'name email')
    .populate('course', 'title slug')
    .lean();

  if (!payment) {
    throw new AppError('Payment not found', 404, 'PAYMENT_NOT_FOUND');
  }

  const ownerId = payment.student?._id?.toString() || payment.student?.toString();
  if (requestingUser.role !== 'admin' && ownerId !== requestingUser._id.toString()) {
    throw new AppError('You do not have permission to download this receipt', 403, 'FORBIDDEN');
  }

  if (payment.paymentStatus !== 'paid') {
    throw new AppError('Receipt is only available for paid payments', 400, 'PAYMENT_NOT_PAID');
  }

  const receiptNumber = `RCP-${payment._id.toString().slice(-8).toUpperCase()}`;
  const paymentMethod =
    payment.provider === 'mock'
      ? 'Demo / test payment'
      : payment.provider === 'razorpay'
      ? 'Razorpay (test mode)'
      : 'Free enrollment';

  const { generateReceiptPdf } = await import('../../services/pdfService.js');
  const pdfBuffer = await generateReceiptPdf({
    receiptNumber,
    paymentDate: payment.createdAt,
    studentName: payment.student?.name || 'Learner',
    studentEmail: payment.student?.email || '',
    courseTitle: payment.course?.title || 'Course',
    amount: payment.amount,
    paymentMethod,
    status: payment.paymentStatus,
    orderId: payment.providerOrderId || '',
  });

  return { pdfBuffer, receiptNumber };
}

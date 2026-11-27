import crypto from 'crypto';
import { env } from '../../config/env.js';
import { getRazorpay, isRazorpayConfigured } from '../../config/razorpay.js';
import { AppError } from '../../middleware/error.middleware.js';
import { Course } from '../courses/course.model.js';
import { Enrollment } from '../enrollments/enrollment.model.js';
import { Notification } from '../notifications/notification.model.js';
import { Progress } from '../progress/progress.model.js';
import { Payment } from './payment.model.js';

const PLATFORM_COMMISSION_RATE = 0.3;

export function verifyRazorpaySignature(orderId, paymentId, signature, secret = env.RAZORPAY_KEY_SECRET) {
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  return expected === signature;
}

export async function createPaymentOrder(studentId, courseId) {
  const course = await Course.findById(courseId).lean();
  if (!course || course.status !== 'published') {
    throw new AppError('Course not found or unavailable', 404, 'COURSE_NOT_FOUND');
  }

  const existingEnrollment = await Enrollment.findOne({ student: studentId, course: courseId }).lean();
  if (existingEnrollment) {
    throw new AppError('You are already enrolled in this course', 409, 'ALREADY_ENROLLED');
  }

  const finalPrice =
    course.discountPrice !== null && course.discountPrice !== undefined && course.discountPrice < course.price
      ? course.discountPrice
      : course.price;

  if (finalPrice <= 0) {
    throw new AppError('This course is free; use free enrollment', 400, 'COURSE_IS_FREE');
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
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: env.RAZORPAY_KEY_ID,
    paymentId: payment._id,
    courseTitle: course.title,
  };
}

/**
 * Idempotently fulfill a paid order and grant course enrollment.
 * Safe to invoke from both client /verify and Razorpay /webhook.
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

  let enrollment = await Enrollment.findOne({ student: payment.student, course: payment.course });
  let isNewEnrollment = false;

  if (!enrollment) {
    enrollment = await Enrollment.create({
      student: payment.student,
      course: payment.course,
      payment: payment._id,
      enrollmentStatus: 'active',
    });
    isNewEnrollment = true;
  }

  await Progress.updateOne(
    { student: payment.student, course: payment.course },
    { $setOnInsert: { student: payment.student, course: payment.course } },
    { upsert: true }
  );

  if (isNewEnrollment) {
    await Course.findByIdAndUpdate(payment.course, { $inc: { totalEnrollments: 1 } });
    await Notification.create({
      recipient: payment.student,
      type: 'enrollment',
      title: 'Enrollment Confirmed',
      message: 'Your payment succeeded and you now have full access to the course.',
      link: `/learn/${payment.course}`,
    });
  }

  return { payment, enrollment, alreadyFulfilled: false };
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

  if (expected !== signatureHeader) {
    throw new AppError('Invalid webhook signature', 400, 'INVALID_WEBHOOK_SIGNATURE');
  }

  const event = JSON.parse(rawBody.toString('utf8'));
  const entity = event?.payload?.payment?.entity;

  if (event.event === 'payment.captured' && entity?.order_id) {
    await fulfillPayment({ orderId: entity.order_id, paymentId: entity.id });
  } else if (event.event === 'payment.failed' && entity?.order_id) {
    await Payment.findOneAndUpdate(
      { providerOrderId: entity.order_id, paymentStatus: 'created' },
      { paymentStatus: 'failed', failureReason: entity.error_description || 'Payment failed' }
    );
  }
}

export async function listStudentPayments(studentId) {
  return Payment.find({ student: studentId })
    .populate('course', 'title slug thumbnail')
    .sort({ createdAt: -1 })
    .lean();
}

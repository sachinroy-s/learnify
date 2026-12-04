import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Course } from '../modules/courses/course.model.js';
import { Enrollment } from '../modules/enrollments/enrollment.model.js';
import { activateEnrollment } from '../modules/enrollments/enrollment.service.js';
import { Payment } from '../modules/payments/payment.model.js';
import { User } from '../modules/users/user.model.js';
import { getEffectivePrice } from '../utils/pricing.js';

/**
 * Idempotent helper to seed DEMO enrollment & mock payment activity for the demo student
 * across 3-4 published demo courses so Admin and Teacher dashboards display real test metrics.
 */
async function seedDemoActivity() {
  await connectDB();

  const student = await User.findOne({ email: env.DEV_STUDENT_EMAIL.toLowerCase(), role: 'student' }).lean();
  if (!student) {
    console.warn(`[seedDemoActivity] Demo student (${env.DEV_STUDENT_EMAIL}) not found. Run "npm run seed" first.`);
    await disconnectDB();
    return;
  }

  const demoCourses = await Course.find({ isDemo: true, status: 'published' })
    .sort({ createdAt: 1 })
    .limit(4)
    .lean();

  if (demoCourses.length === 0) {
    console.warn('[seedDemoActivity] No published demo courses found. Run "npm run seed:courses" first.');
    await disconnectDB();
    return;
  }

  let created = 0;
  let skipped = 0;

  for (const course of demoCourses) {
    const existing = await Enrollment.findOne({ student: student._id, course: course._id }).lean();
    if (existing) {
      skipped += 1;
      continue;
    }

    const amount = getEffectivePrice(course);
    const platformFee = Number((amount * 0.3).toFixed(2));
    const instructorEarnings = Number((amount - platformFee).toFixed(2));

    const payment = await Payment.create({
      student: student._id,
      course: course._id,
      amount,
      currency: 'INR',
      platformFee,
      instructorEarnings,
      provider: 'mock',
      providerOrderId: `mock_demo_order_${course._id.toString().slice(-10)}`,
      providerPaymentId: `mock_demo_pay_${course._id.toString().slice(-10)}`,
      paymentStatus: 'paid',
    });

    await activateEnrollment({
      studentId: student._id,
      courseId: course._id,
      paymentId: payment._id,
      courseTitle: course.title,
    });

    created += 1;
  }

  console.log(`[seedDemoActivity] DEMO DATA summary -> created: ${created}, skipped: ${skipped}`);
  await disconnectDB();
}

seedDemoActivity().catch(async (err) => {
  console.error('[seedDemoActivity] Error:', err);
  await disconnectDB();
  process.exit(1);
});

import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { sendResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendEmail } from '../utils/email.js';
import { env } from '../config/env.js';
import { validate } from '../middleware/validate.middleware.js';
import authRoutes from '../modules/auth/auth.routes.js';
import categoryRoutes from '../modules/categories/category.routes.js';
import courseRoutes from '../modules/courses/course.routes.js';
import userRoutes from '../modules/users/user.routes.js';
import instructorRoutes from '../modules/instructors/instructor.routes.js';
import sectionRoutes from '../modules/sections/section.routes.js';
import lessonRoutes from '../modules/lessons/lesson.routes.js';
import mediaRoutes from '../modules/media/media.routes.js';
import adminRoutes from '../modules/admin/admin.routes.js';
import enrollmentRoutes from '../modules/enrollments/enrollment.routes.js';
import progressRoutes from '../modules/progress/progress.routes.js';
import paymentRoutes from '../modules/payments/payment.routes.js';
import wishlistRoutes from '../modules/wishlist/wishlist.routes.js';
import notificationRoutes from '../modules/notifications/notification.routes.js';
import certificateRoutes from '../modules/certificates/certificate.routes.js';
import statsRoutes from './stats.routes.js';

const router = Router();

const contactSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email(),
    subject: z.string().trim().min(3).max(150),
    message: z.string().trim().min(10).max(2000),
  }),
};

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Health check endpoint
 *     responses:
 *       200:
 *         description: Server is healthy
 */
router.get('/health', (req, res) => {
  const dbState = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  return sendResponse(res, {
    message: 'Learnify API is running',
    data: {
      status: 'ok',
      database: dbState,
      timestamp: new Date().toISOString(),
    },
  });
});

router.post(
  '/contact',
  validate(contactSchema),
  asyncHandler(async (req, res) => {
    const { name, email, subject, message } = req.body;
    await sendEmail({
      to: env.EMAIL_FROM,
      subject: `[Learnify Contact] ${subject}`,
      text: `From: ${name} <${email}>\n\n${message}`,
    });
    return sendResponse(res, {
      message: 'Your message has been received. Our team will get back to you shortly.',
    });
  })
);

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/courses', courseRoutes);
router.use('/users', userRoutes);
router.use('/instructors', instructorRoutes);
router.use('/sections', sectionRoutes);
router.use('/lessons', lessonRoutes);
router.use('/media', mediaRoutes);
router.use('/admin', adminRoutes);
router.use('/enrollments', enrollmentRoutes);
router.use('/progress', progressRoutes);
router.use('/payments', paymentRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/notifications', notificationRoutes);
router.use('/certificates', certificateRoutes);
router.use('/stats', statsRoutes);

export default router;

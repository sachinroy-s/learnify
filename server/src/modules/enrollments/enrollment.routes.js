import { Router } from 'express';
import { requireRole, verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as enrollmentController from './enrollment.controller.js';

const router = Router();

/**
 * @openapi
 * /enrollments/free:
 *   post:
 *     tags: [Enrollments]
 *     summary: Enroll in a free published course
 *     responses:
 *       201: { description: Enrolled }
 * /enrollments/my-learning:
 *   get:
 *     tags: [Enrollments]
 *     summary: List enrolled courses with progress
 *     responses:
 *       200: { description: My learning list }
 * /enrollments/check/{courseId}:
 *   get:
 *     tags: [Enrollments]
 *     summary: Check enrollment status for a course
 *     responses:
 *       200: { description: Enrollment status }
 */
router.use(verifyJWT);
router.post('/free', requireRole('student', 'teacher'), validate(enrollmentController.enrollFreeSchema), enrollmentController.enrollFree);
router.get('/my-learning', enrollmentController.myLearning);
router.get('/check/:courseId', enrollmentController.check);

export default router;

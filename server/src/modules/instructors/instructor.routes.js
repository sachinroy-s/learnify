import { Router } from 'express';
import { requireRole, verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as instructorController from './instructor.controller.js';
import { applyInstructorSchema } from './instructor.validator.js';

const router = Router();

/**
 * @openapi
 * /instructors/apply:
 *   post:
 *     tags: [Instructors]
 *     summary: Apply to become an instructor
 *     responses:
 *       201: { description: Application submitted }
 * /instructors/application-status:
 *   get:
 *     tags: [Instructors]
 *     summary: Get current user's instructor application status
 *     responses:
 *       200: { description: Application status }
 * /instructors/dashboard:
 *   get:
 *     tags: [Instructors]
 *     summary: Get instructor KPIs and recent courses
 *     responses:
 *       200: { description: Instructor dashboard }
 */
router.use(verifyJWT);

router.post('/apply', validate(applyInstructorSchema), instructorController.apply);
router.get('/application-status', instructorController.getApplicationStatus);
router.get('/dashboard', requireRole('instructor', 'admin'), instructorController.getDashboard);

export default router;

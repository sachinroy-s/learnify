import { Router } from 'express';
import { requireRole, verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as adminController from './admin.controller.js';

const router = Router();

/**
 * @openapi
 * /admin/stats:
 *   get:
 *     tags: [Admin]
 *     summary: Platform statistics and recent registrations
 *     responses:
 *       200: { description: Admin stats }
 * /admin/users:
 *   get:
 *     tags: [Admin]
 *     summary: List platform users
 *     responses:
 *       200: { description: Users }
 * /admin/users/{id}/status:
 *   patch:
 *     tags: [Admin]
 *     summary: Suspend or activate a user account
 *     responses:
 *       200: { description: Updated }
 * /admin/instructor-applications:
 *   get:
 *     tags: [Admin]
 *     summary: List instructor applications
 *     responses:
 *       200: { description: Applications }
 * /admin/instructor-applications/{id}/review:
 *   patch:
 *     tags: [Admin]
 *     summary: Approve or reject an instructor application
 *     responses:
 *       200: { description: Reviewed }
 * /admin/courses:
 *   get:
 *     tags: [Admin]
 *     summary: List courses for moderation
 *     responses:
 *       200: { description: Courses }
 * /admin/courses/{id}/moderate:
 *   patch:
 *     tags: [Admin]
 *     summary: Approve, reject, or suspend a course
 *     responses:
 *       200: { description: Moderated }
 * /admin/audit-logs:
 *   get:
 *     tags: [Admin]
 *     summary: List administrative audit logs
 *     responses:
 *       200: { description: Audit logs }
 */
router.use(verifyJWT, requireRole('admin'));

router.get('/stats', adminController.getStats);
router.get('/users', adminController.getUsers);
router.patch('/users/:id/status', validate(adminController.userStatusSchema), adminController.updateUserStatus);
router.patch('/users/:id/role', validate(adminController.userRoleSchema), adminController.updateUserRole);
router.get('/instructor-applications', adminController.getApplications);
router.patch(
  '/instructor-applications/:id/review',
  validate(adminController.reviewAppSchema),
  adminController.reviewApplication
);
router.get('/courses', adminController.getCourses);
router.get('/courses/:id/preview', adminController.getCoursePreview);
router.patch(
  '/courses/:id/moderate',
  validate(adminController.moderateCourseSchema),
  adminController.moderateCourse
);
router.get('/reviews', adminController.getReviews);
router.delete('/reviews/:id', adminController.deleteReview);
router.get('/payments', adminController.getPayments);
router.get('/audit-logs', adminController.getAuditLogs);

export default router;

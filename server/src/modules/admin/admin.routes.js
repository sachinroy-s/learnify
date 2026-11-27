import { Router } from 'express';
import { requireRole, verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as adminController from './admin.controller.js';

const router = Router();

router.use(verifyJWT, requireRole('admin'));

router.get('/stats', adminController.getStats);
router.get('/users', adminController.getUsers);
router.patch('/users/:id/status', validate(adminController.userStatusSchema), adminController.updateUserStatus);
router.get('/instructor-applications', adminController.getApplications);
router.patch(
  '/instructor-applications/:id/review',
  validate(adminController.reviewAppSchema),
  adminController.reviewApplication
);
router.get('/courses', adminController.getCourses);
router.patch(
  '/courses/:id/moderate',
  validate(adminController.moderateCourseSchema),
  adminController.moderateCourse
);
router.get('/payments', adminController.getPayments);
router.get('/audit-logs', adminController.getAuditLogs);

export default router;

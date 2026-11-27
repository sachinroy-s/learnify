import { Router } from 'express';
import { requireRole, verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as courseController from './course.controller.js';
import { createCourseSchema, updateCourseSchema } from './course.validator.js';

const router = Router();

// Public routes
router.get('/', courseController.getCourses);
router.get('/featured', courseController.getFeatured);

// Instructor routes
router.get(
  '/instructor/my-courses',
  verifyJWT,
  requireRole('instructor', 'admin'),
  courseController.getInstructorCourses
);
router.get(
  '/instructor/:courseId',
  verifyJWT,
  requireRole('instructor', 'admin'),
  courseController.getInstructorCourseById
);
router.post(
  '/',
  verifyJWT,
  requireRole('instructor', 'admin'),
  validate(createCourseSchema),
  courseController.createCourse
);
router.patch(
  '/:courseId',
  verifyJWT,
  requireRole('instructor', 'admin'),
  validate(updateCourseSchema),
  courseController.updateCourse
);
router.delete(
  '/:courseId',
  verifyJWT,
  requireRole('instructor', 'admin'),
  courseController.deleteCourse
);
router.post(
  '/:courseId/submit',
  verifyJWT,
  requireRole('instructor', 'admin'),
  courseController.submitCourse
);

// Public parameterized routes (keep after specific routes)
router.get('/:courseId/reviews', courseController.getCourseReviews);
router.post('/:courseId/reviews', verifyJWT, courseController.submitReview);
router.get('/:slug', courseController.getCourseBySlug);

export default router;

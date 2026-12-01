import { Router } from 'express';
import { requireRole, verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as courseController from './course.controller.js';
import { createCourseSchema, updateCourseSchema } from './course.validator.js';

const router = Router();

/**
 * @openapi
 * /courses:
 *   get:
 *     tags: [Courses]
 *     summary: Search, filter, sort, and paginate published courses
 *     responses:
 *       200: { description: Course list }
 *   post:
 *     tags: [Courses]
 *     summary: Create a draft course (Instructor)
 *     responses:
 *       201: { description: Draft created }
 * /courses/featured:
 *   get:
 *     tags: [Courses]
 *     summary: Get featured/trending courses, categories, and top instructors
 *     responses:
 *       200: { description: Marketplace highlights }
 * /courses/{slug}:
 *   get:
 *     tags: [Courses]
 *     summary: Get published course details by slug
 *     responses:
 *       200: { description: Course details }
 * /courses/{courseId}/submit:
 *   post:
 *     tags: [Courses]
 *     summary: Submit draft course for admin review
 *     responses:
 *       200: { description: Submitted }
 * /courses/{courseId}/reviews:
 *   get:
 *     tags: [Courses]
 *     summary: List course reviews
 *     responses:
 *       200: { description: Reviews }
 *   post:
 *     tags: [Courses]
 *     summary: Submit or update course review (Enrolled Student)
 *     responses:
 *       201: { description: Review saved }
 */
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

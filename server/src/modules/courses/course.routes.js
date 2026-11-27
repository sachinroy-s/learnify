import { Router } from 'express';
import * as courseController from './course.controller.js';

const router = Router();

router.get('/', courseController.getCourses);
router.get('/featured', courseController.getFeatured);
router.get('/:courseId/reviews', courseController.getCourseReviews);
router.get('/:slug', courseController.getCourseBySlug);

export default router;

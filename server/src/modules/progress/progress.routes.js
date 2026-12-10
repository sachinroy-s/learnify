import { Router } from 'express';
import { verifyJWT } from '../../middleware/auth.middleware.js';
import { lessonProgressLimiter } from '../../middleware/rateLimit.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as progressController from './progress.controller.js';

const router = Router();

/**
 * @openapi
 * /progress/{courseId}:
 *   get:
 *     tags: [Learning & Progress]
 *     summary: Get course curriculum and student learning progress
 *     responses:
 *       200: { description: Learning state }
 * /progress/{courseId}/position:
 *   patch:
 *     tags: [Learning & Progress]
 *     summary: Save last watched lesson and video timestamp
 *     responses:
 *       200: { description: Position saved }
 * /progress/{courseId}/complete-lesson:
 *   post:
 *     tags: [Learning & Progress]
 *     summary: Toggle lesson completion and auto-issue certificate at 100%
 *     responses:
 *       200: { description: Progress updated }
 */
router.use(verifyJWT);
router.get('/:courseId', progressController.getLearningState);
router.patch('/:courseId/position', validate(progressController.positionSchema), progressController.updatePosition);
router.post(
  '/:courseId/lessons/:lessonId/reached-end',
  lessonProgressLimiter,
  progressController.reachedEnd
);
router.post(
  '/:courseId/complete-lesson',
  validate(progressController.completeLessonSchema),
  progressController.completeLesson
);

export default router;

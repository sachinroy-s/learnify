import { Router } from 'express';
import { verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as progressController from './progress.controller.js';

const router = Router();

router.use(verifyJWT);
router.get('/:courseId', progressController.getLearningState);
router.patch('/:courseId/position', validate(progressController.positionSchema), progressController.updatePosition);
router.post(
  '/:courseId/complete-lesson',
  validate(progressController.completeLessonSchema),
  progressController.completeLesson
);

export default router;

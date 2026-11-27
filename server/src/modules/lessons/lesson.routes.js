import { Router } from 'express';
import { optionalAuth, requireRole, verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as lessonController from './lesson.controller.js';

const router = Router();

// Protected/preview playback endpoint (before instructor-only middleware)
router.get('/:lessonId/play', optionalAuth, lessonController.playLesson);

router.use(verifyJWT, requireRole('instructor', 'admin'));

router.post(
  '/section/:sectionId',
  validate(lessonController.lessonBodySchema),
  lessonController.create
);
router.patch(
  '/section/:sectionId/reorder',
  validate(lessonController.reorderLessonsSchema),
  lessonController.reorder
);
router.patch(
  '/:lessonId',
  validate(lessonController.lessonBodySchema.body ? { body: lessonController.lessonBodySchema.body.partial() } : {}),
  lessonController.update
);
router.delete('/:lessonId', lessonController.remove);

export default router;

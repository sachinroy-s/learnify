import { Router } from 'express';
import { requireRole, verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as sectionController from './section.controller.js';

const router = Router();

router.use(verifyJWT, requireRole('instructor', 'admin'));

router.post(
  '/course/:courseId',
  validate(sectionController.sectionBodySchema),
  sectionController.create
);
router.patch(
  '/course/:courseId/reorder',
  validate(sectionController.reorderSectionsSchema),
  sectionController.reorder
);
router.patch(
  '/:sectionId',
  validate(sectionController.sectionBodySchema),
  sectionController.update
);
router.delete('/:sectionId', sectionController.remove);

export default router;

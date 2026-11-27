import { Router } from 'express';
import { verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as enrollmentController from './enrollment.controller.js';

const router = Router();

router.use(verifyJWT);
router.post('/free', validate(enrollmentController.enrollFreeSchema), enrollmentController.enrollFree);
router.get('/my-learning', enrollmentController.myLearning);
router.get('/check/:courseId', enrollmentController.check);

export default router;

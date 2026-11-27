import { Router } from 'express';
import { requireRole, verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as instructorController from './instructor.controller.js';
import { applyInstructorSchema } from './instructor.validator.js';

const router = Router();

router.use(verifyJWT);

router.post('/apply', validate(applyInstructorSchema), instructorController.apply);
router.get('/application-status', instructorController.getApplicationStatus);
router.get('/dashboard', requireRole('instructor', 'admin'), instructorController.getDashboard);

export default router;

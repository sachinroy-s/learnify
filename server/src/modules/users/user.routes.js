import { Router } from 'express';
import * as userController from './user.controller.js';

const router = Router();

router.get('/instructors/:id', userController.getInstructorProfile);

export default router;

import { Router } from 'express';
import { requireRole, verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as categoryController from './category.controller.js';

const router = Router();

router.get('/', categoryController.getCategories);
router.get('/all', verifyJWT, requireRole('admin'), categoryController.getAllCategoriesAdmin);
router.post('/', verifyJWT, requireRole('admin'), validate(categoryController.categoryBodySchema), categoryController.create);
router.patch('/:id', verifyJWT, requireRole('admin'), categoryController.update);
router.delete('/:id', verifyJWT, requireRole('admin'), categoryController.remove);

export default router;

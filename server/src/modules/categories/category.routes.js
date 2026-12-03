import { Router } from 'express';
import { requireRole, verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as categoryController from './category.controller.js';

const router = Router();

/**
 * @openapi
 * /categories:
 *   get:
 *     tags: [Categories]
 *     summary: List active categories
 *     responses:
 *       200: { description: Active categories }
 *   post:
 *     tags: [Categories]
 *     summary: Create a category (Admin)
 *     responses:
 *       201: { description: Created }
 * /categories/{id}:
 *   patch:
 *     tags: [Categories]
 *     summary: Update a category (Admin)
 *     responses:
 *       200: { description: Updated }
 *   delete:
 *     tags: [Categories]
 *     summary: Delete a category (Admin)
 *     responses:
 *       200: { description: Deleted }
 */
router.get('/', categoryController.getCategories);
router.get('/all', verifyJWT, requireRole('admin'), categoryController.getAllCategoriesAdmin);
router.post(
  '/',
  verifyJWT,
  requireRole('teacher', 'admin'),
  validate(categoryController.categoryBodySchema),
  categoryController.create
);
router.patch('/:id', verifyJWT, requireRole('admin'), validate({ body: categoryController.categoryBodySchema.body.partial() }), categoryController.update);
router.delete('/:id', verifyJWT, requireRole('admin'), categoryController.remove);

export default router;

import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as categoryService from './category.service.js';

export const categoryBodySchema = {
  body: z.object({
    name: z.string().trim().min(2).max(60),
    description: z.string().trim().max(300).optional().default(''),
    icon: z.string().trim().optional().default('BookOpen'),
    isActive: z.boolean().optional(),
  }),
};

export const getCategories = asyncHandler(async (req, res) => {
  const categories = await categoryService.listActiveCategories();
  return sendResponse(res, { message: 'Categories fetched successfully', data: { categories } });
});

export const getAllCategoriesAdmin = asyncHandler(async (req, res) => {
  const categories = await categoryService.listAllCategories();
  return sendResponse(res, { message: 'All categories fetched', data: { categories } });
});

export const create = asyncHandler(async (req, res) => {
  const category = await categoryService.createCategory(req.body);
  return sendResponse(res, { statusCode: 201, message: 'Category created', data: { category } });
});

export const update = asyncHandler(async (req, res) => {
  const category = await categoryService.updateCategory(req.params.id, req.body);
  return sendResponse(res, { message: 'Category updated', data: { category } });
});

export const remove = asyncHandler(async (req, res) => {
  await categoryService.deleteCategory(req.params.id);
  return sendResponse(res, { message: 'Category deleted' });
});

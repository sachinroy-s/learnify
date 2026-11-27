import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as categoryService from './category.service.js';

export const getCategories = asyncHandler(async (req, res) => {
  const categories = await categoryService.listActiveCategories();
  return sendResponse(res, {
    message: 'Categories fetched successfully',
    data: { categories },
  });
});

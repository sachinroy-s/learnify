import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendResponse } from '../utils/apiResponse.js';
import { Category } from '../modules/categories/category.model.js';
import { Course } from '../modules/courses/course.model.js';
import { User } from '../modules/users/user.model.js';

const router = Router();

router.get(
  '/public',
  asyncHandler(async (req, res) => {
    const [totalPublishedCourses, totalCategories, totalLearners] = await Promise.all([
      Course.countDocuments({ status: 'published' }),
      Category.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'student' }),
    ]);

    return sendResponse(res, {
      message: 'Public platform stats fetched',
      data: {
        totalPublishedCourses,
        totalCategories,
        totalLearners,
      },
    });
  })
);

export default router;

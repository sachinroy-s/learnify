import { Router } from 'express';
import { z } from 'zod';
import { verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import { sanitizeUser } from '../auth/auth.service.js';
import { User } from './user.model.js';
import * as userController from './user.controller.js';

const router = Router();

const updateProfileSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    headline: z.string().trim().max(120).optional(),
    bio: z.string().trim().max(1000).optional(),
    avatar: z
      .object({
        url: z.string().optional(),
        publicId: z.string().optional(),
      })
      .optional(),
  }),
};

router.get('/instructors/:id', userController.getInstructorProfile);
router.patch(
  '/profile',
  verifyJWT,
  validate(updateProfileSchema),
  asyncHandler(async (req, res) => {
    const updated = await User.findByIdAndUpdate(req.user._id, req.body, {
      new: true,
      runValidators: true,
    });
    return sendResponse(res, {
      message: 'Profile updated',
      data: { user: sanitizeUser(updated) },
    });
  })
);

export default router;

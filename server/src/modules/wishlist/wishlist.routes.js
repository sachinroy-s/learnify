import { Router } from 'express';
import { verifyJWT } from '../../middleware/auth.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import { Wishlist } from './wishlist.model.js';

const router = Router();
router.use(verifyJWT);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const items = await Wishlist.find({ student: req.user._id })
      .populate({
        path: 'course',
        populate: [
          { path: 'instructor', select: 'name' },
          { path: 'category', select: 'name slug' },
        ],
      })
      .sort({ createdAt: -1 })
      .lean();
    return sendResponse(res, {
      message: 'Wishlist fetched',
      data: { wishlist: items.filter((i) => i.course) },
    });
  })
);

router.post(
  '/:courseId',
  asyncHandler(async (req, res) => {
    await Wishlist.updateOne(
      { student: req.user._id, course: req.params.courseId },
      { $setOnInsert: { student: req.user._id, course: req.params.courseId } },
      { upsert: true }
    );
    return sendResponse(res, { statusCode: 201, message: 'Added to wishlist' });
  })
);

router.delete(
  '/:courseId',
  asyncHandler(async (req, res) => {
    await Wishlist.findOneAndDelete({ student: req.user._id, course: req.params.courseId });
    return sendResponse(res, { message: 'Removed from wishlist' });
  })
);

export default router;

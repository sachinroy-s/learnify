import { Router } from 'express';
import { verifyJWT } from '../../middleware/auth.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import { Notification } from './notification.model.js';

const router = Router();
router.use(verifyJWT);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const notifications = await Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return sendResponse(res, {
      message: 'Notifications fetched',
      data: { notifications, unreadCount },
    });
  })
);

router.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
    return sendResponse(res, { message: 'All notifications marked as read' });
  })
);

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { isRead: true }
    );
    return sendResponse(res, { message: 'Notification marked as read' });
  })
);

export default router;

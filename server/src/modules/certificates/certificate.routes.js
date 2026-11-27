import { Router } from 'express';
import { verifyJWT } from '../../middleware/auth.middleware.js';
import { AppError } from '../../middleware/error.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import { Certificate } from './certificate.model.js';

const router = Router();

router.get(
  '/verify/:certificateNumber',
  asyncHandler(async (req, res) => {
    const certificate = await Certificate.findOne({
      certificateNumber: req.params.certificateNumber,
    })
      .populate('student', 'name')
      .populate('course', 'title slug')
      .lean();

    if (!certificate) {
      throw new AppError('Certificate not found', 404, 'CERTIFICATE_NOT_FOUND');
    }

    return sendResponse(res, { message: 'Certificate verified', data: { certificate } });
  })
);

router.get(
  '/my',
  verifyJWT,
  asyncHandler(async (req, res) => {
    const certificates = await Certificate.find({ student: req.user._id })
      .populate('course', 'title slug thumbnail')
      .sort({ issuedAt: -1 })
      .lean();

    return sendResponse(res, { message: 'Certificates fetched', data: { certificates } });
  })
);

export default router;

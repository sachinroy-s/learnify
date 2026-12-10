import mongoose from 'mongoose';
import { Router } from 'express';
import { env } from '../../config/env.js';
import { requireRole, verifyJWT } from '../../middleware/auth.middleware.js';
import { AppError } from '../../middleware/error.middleware.js';
import { pdfDownloadLimiter } from '../../middleware/rateLimit.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import { generateCertificatePdf } from '../../services/pdfService.js';
import { Certificate } from './certificate.model.js';

const router = Router();

function getCourseAttribution(course) {
  if (!course) return 'Learnify Platform';
  if (course.isExternal && course.sourceChannelName) {
    return `Course content by ${course.sourceChannelName}`;
  }
  if (course.instructor?.name) {
    return `Instructor: ${course.instructor.name}`;
  }
  return 'Learnify Platform';
}

router.get(
  '/verify/:certificateNumber',
  asyncHandler(async (req, res) => {
    const certificate = await Certificate.findOne({
      certificateNumber: req.params.certificateNumber,
    })
      .populate('student', 'name')
      .populate({
        path: 'course',
        select: 'title slug totalDuration isExternal sourceChannelName instructor',
        populate: { path: 'instructor', select: 'name' },
      })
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
      .populate('student', 'name')
      .populate({
        path: 'course',
        select: 'title slug thumbnail totalDuration isExternal sourceChannelName instructor',
        populate: { path: 'instructor', select: 'name' },
      })
      .sort({ issuedAt: -1 })
      .lean();

    return sendResponse(res, { message: 'Certificates fetched', data: { certificates } });
  })
);

router.get(
  '/:id/download',
  verifyJWT,
  requireRole('student', 'admin'),
  pdfDownloadLimiter,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid certificate ID', 400, 'INVALID_ID');
    }

    const certificate = await Certificate.findById(id)
      .populate('student', 'name')
      .populate({
        path: 'course',
        select: 'title slug totalDuration isExternal sourceChannelName instructor',
        populate: { path: 'instructor', select: 'name' },
      })
      .lean();

    if (!certificate) {
      throw new AppError('Certificate not found', 404, 'CERTIFICATE_NOT_FOUND');
    }

    const ownerId = certificate.student?._id?.toString() || certificate.student?.toString();
    if (req.user.role !== 'admin' && ownerId !== req.user._id.toString()) {
      throw new AppError('You do not have permission to download this certificate', 403, 'FORBIDDEN');
    }

    const clientBase = (env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
    const verifyUrl = `${clientBase}/verify/${certificate.certificateNumber}`;
    const pdfBuffer = await generateCertificatePdf({
      certificateNumber: certificate.certificateNumber,
      studentName: certificate.student?.name || 'Learner',
      courseTitle: certificate.course?.title || 'Course',
      attributionText: getCourseAttribution(certificate.course),
      issuedAt: certificate.issuedAt || certificate.createdAt,
      totalDurationSeconds: certificate.course?.totalDuration || 0,
      verifyUrl,
    });

    const slugPart = (certificate.course?.slug || 'course').replace(/[^a-zA-Z0-9_-]/g, '-');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Learnify-Certificate-${slugPart}.pdf"`
    );
    return res.status(200).send(pdfBuffer);
  })
);

export default router;

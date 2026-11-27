import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as enrollmentService from './enrollment.service.js';

export const enrollFreeSchema = {
  body: z.object({ courseId: z.string().min(1) }),
};

export const enrollFree = asyncHandler(async (req, res) => {
  const enrollment = await enrollmentService.enrollFreeCourse(req.user._id, req.body.courseId);
  return sendResponse(res, { statusCode: 201, message: 'Enrolled successfully', data: { enrollment } });
});

export const myLearning = asyncHandler(async (req, res) => {
  const items = await enrollmentService.getMyLearning(req.user._id);
  return sendResponse(res, { message: 'My learning fetched', data: { enrollments: items } });
});

export const check = asyncHandler(async (req, res) => {
  const data = await enrollmentService.checkEnrollment(req.user._id, req.params.courseId);
  return sendResponse(res, { message: 'Enrollment status checked', data });
});

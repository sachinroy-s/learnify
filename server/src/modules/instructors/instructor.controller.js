import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as instructorService from './instructor.service.js';

export const apply = asyncHandler(async (req, res) => {
  const application = await instructorService.submitInstructorApplication(req.user, req.body);
  return sendResponse(res, {
    statusCode: 201,
    message: 'Instructor application submitted for review',
    data: { application },
  });
});

export const getApplicationStatus = asyncHandler(async (req, res) => {
  const application = await instructorService.getOwnApplicationStatus(req.user._id);
  return sendResponse(res, {
    message: 'Application status fetched',
    data: { application },
  });
});

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await instructorService.getInstructorDashboardStats(req.user._id);
  return sendResponse(res, {
    message: 'Instructor dashboard fetched',
    data,
  });
});

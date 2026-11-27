import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as userService from './user.service.js';

export const getInstructorProfile = asyncHandler(async (req, res) => {
  const data = await userService.getInstructorPublicProfile(req.params.id);
  return sendResponse(res, {
    message: 'Instructor profile fetched',
    data,
  });
});

import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as progressService from './progress.service.js';

export const positionSchema = {
  body: z.object({
    lessonId: z.string().min(1),
    positionSeconds: z.coerce.number().min(0),
  }),
};

export const completeLessonSchema = {
  body: z.object({
    lessonId: z.string().min(1),
  }),
};

export const getLearningState = asyncHandler(async (req, res) => {
  const data = await progressService.getCourseLearningState(req.user._id, req.params.courseId);
  return sendResponse(res, { message: 'Learning state fetched', data });
});

export const updatePosition = asyncHandler(async (req, res) => {
  const progress = await progressService.updateWatchPosition(req.user._id, req.params.courseId, req.body);
  return sendResponse(res, { message: 'Watch position saved', data: { progress } });
});

export const reachedEnd = asyncHandler(async (req, res) => {
  const data = await progressService.markLessonReachedEnd(
    req.user._id,
    req.params.courseId,
    req.params.lessonId
  );
  return sendResponse(res, { message: 'Lesson end recorded', data });
});

export const completeLesson = asyncHandler(async (req, res) => {
  const data = await progressService.toggleLessonCompletion(
    req.user._id,
    req.params.courseId,
    req.body.lessonId
  );
  return sendResponse(res, { message: 'Lesson progress updated', data });
});

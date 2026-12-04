import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as lessonService from './lesson.service.js';

export const lessonBodySchema = {
  body: z.object({
    title: z.string().trim().min(2).max(150),
    description: z.string().trim().max(2000).optional().default(''),
    notes: z.string().trim().max(5000).optional().default(''),
    videoUrl: z.string().trim().optional().default(''),
    videoPublicId: z.string().trim().optional().default(''),
    videoProvider: z.enum(['youtube', 'upload']).optional().default('upload'),
    youtubeVideoId: z.string().trim().optional().default(''),
    startSeconds: z.coerce.number().min(0).optional().default(0),
    endSeconds: z.coerce.number().min(0).nullable().optional(),
    duration: z.coerce.number().min(0).optional().default(0),
    isPreview: z.boolean().optional().default(false),
    resources: z
      .array(
        z.object({
          title: z.string().trim().min(1),
          url: z.string().trim().min(1),
          publicId: z.string().optional().default(''),
          fileType: z.string().optional().default(''),
          fileSize: z.coerce.number().optional().default(0),
        })
      )
      .optional(),
  }),
};

export const reorderLessonsSchema = {
  body: z.object({
    orderedIds: z.array(z.string().min(1)).min(1),
  }),
};

export const create = asyncHandler(async (req, res) => {
  const lesson = await lessonService.createLesson(req.params.sectionId, req.user, req.body);
  return sendResponse(res, { statusCode: 201, message: 'Lesson created', data: { lesson } });
});

export const update = asyncHandler(async (req, res) => {
  const lesson = await lessonService.updateLesson(req.params.lessonId, req.user, req.body);
  return sendResponse(res, { message: 'Lesson updated', data: { lesson } });
});

export const remove = asyncHandler(async (req, res) => {
  await lessonService.deleteLesson(req.params.lessonId, req.user);
  return sendResponse(res, { message: 'Lesson deleted' });
});

export const reorder = asyncHandler(async (req, res) => {
  await lessonService.reorderLessons(req.params.sectionId, req.user, req.body.orderedIds);
  return sendResponse(res, { message: 'Lessons reordered' });
});


export const playLesson = asyncHandler(async (req, res) => {
  const lesson = await lessonService.getPlayableLesson(req.params.lessonId, req.user);
  return sendResponse(res, { message: 'Lesson playback authorized', data: { lesson } });
});

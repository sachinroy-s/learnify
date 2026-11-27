import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as sectionService from './section.service.js';

export const sectionBodySchema = {
  body: z.object({
    title: z.string().trim().min(2).max(120),
    description: z.string().trim().max(500).optional(),
  }),
};

export const reorderSectionsSchema = {
  body: z.object({
    orderedIds: z.array(z.string().min(1)).min(1),
  }),
};

export const create = asyncHandler(async (req, res) => {
  const section = await sectionService.createSection(req.params.courseId, req.user, req.body);
  return sendResponse(res, { statusCode: 201, message: 'Section created', data: { section } });
});

export const update = asyncHandler(async (req, res) => {
  const section = await sectionService.updateSection(req.params.sectionId, req.user, req.body);
  return sendResponse(res, { message: 'Section updated', data: { section } });
});

export const remove = asyncHandler(async (req, res) => {
  await sectionService.deleteSection(req.params.sectionId, req.user);
  return sendResponse(res, { message: 'Section deleted' });
});

export const reorder = asyncHandler(async (req, res) => {
  await sectionService.reorderSections(req.params.courseId, req.user, req.body.orderedIds);
  return sendResponse(res, { message: 'Sections reordered' });
});

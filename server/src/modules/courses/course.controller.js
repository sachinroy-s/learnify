import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as courseService from './course.service.js';
import * as reviewService from '../reviews/review.service.js';

export const getCourses = asyncHandler(async (req, res) => {
  const { courses, meta } = await courseService.listPublishedCourses(req.query);
  return sendResponse(res, {
    message: 'Courses fetched successfully',
    data: { courses },
    meta,
  });
});

export const getFeatured = asyncHandler(async (req, res) => {
  const data = await courseService.getMarketplaceHighlights();
  return sendResponse(res, {
    message: 'Marketplace highlights fetched',
    data,
  });
});

export const getCourseBySlug = asyncHandler(async (req, res) => {
  const data = await courseService.getPublishedCourseBySlug(req.params.slug);
  return sendResponse(res, {
    message: 'Course details fetched',
    data,
  });
});

export const getCourseReviews = asyncHandler(async (req, res) => {
  const { reviews, meta } = await reviewService.listCourseReviews(req.params.courseId, req.query);
  return sendResponse(res, {
    message: 'Reviews fetched',
    data: { reviews },
    meta,
  });
});

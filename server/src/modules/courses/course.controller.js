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

export const getCourseById = asyncHandler(async (req, res) => {
  const course = await courseService.getPublishedCourseById(req.params.courseId);
  return sendResponse(res, {
    message: 'Course fetched',
    data: { course },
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


export const getInstructorCourses = asyncHandler(async (req, res) => {
  const courses = await courseService.listInstructorCourses(req.user._id);
  return sendResponse(res, { message: 'Instructor courses fetched', data: { courses } });
});

export const getInstructorCourseById = asyncHandler(async (req, res) => {
  const data = await courseService.getInstructorCourseDetails(req.params.courseId, req.user);
  return sendResponse(res, { message: 'Instructor course fetched', data });
});

export const createCourse = asyncHandler(async (req, res) => {
  const course = await courseService.createInstructorCourse(req.user._id, req.body);
  return sendResponse(res, { statusCode: 201, message: 'Course draft created', data: { course } });
});

export const importYouTubeCourse = asyncHandler(async (req, res) => {
  const course = await courseService.importYouTubeCourse(req.user._id, req.body);
  return sendResponse(res, {
    statusCode: 201,
    message: 'YouTube course imported',
    data: { course },
  });
});

export const updateCourse = asyncHandler(async (req, res) => {
  const course = await courseService.updateInstructorCourse(req.params.courseId, req.user, req.body);
  return sendResponse(res, { message: 'Course updated', data: { course } });
});

export const deleteCourse = asyncHandler(async (req, res) => {
  await courseService.deleteInstructorCourse(req.params.courseId, req.user);
  return sendResponse(res, { message: 'Course deleted' });
});

export const submitCourse = asyncHandler(async (req, res) => {
  const course = await courseService.submitCourseForReview(req.params.courseId, req.user);
  return sendResponse(res, { message: 'Course submitted for admin review', data: { course } });
});


export const submitReview = asyncHandler(async (req, res) => {
  const review = await reviewService.upsertCourseReview(
    req.user._id,
    req.params.courseId,
    req.body
  );
  return sendResponse(res, { statusCode: 201, message: 'Review saved', data: { review } });
});

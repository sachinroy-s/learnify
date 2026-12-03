import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as adminService from './admin.service.js';

export const userStatusSchema = {
  body: z.object({ accountStatus: z.enum(['active', 'suspended']) }),
};

export const userRoleSchema = {
  body: z.object({ role: z.enum(['student', 'teacher', 'admin']) }),
};

export const reviewAppSchema = {
  body: z.object({
    status: z.enum(['approved', 'rejected']),
    rejectionReason: z.string().trim().optional().default(''),
  }),
};

export const moderateCourseSchema = {
  body: z.object({
    status: z.enum(['published', 'rejected', 'unpublished', 'suspended']).optional(),
    rejectionReason: z.string().trim().optional().default(''),
    isFeatured: z.boolean().optional(),
  }),
};

export const getStats = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminStats();
  return sendResponse(res, { message: 'Admin stats fetched', data });
});

export const getUsers = asyncHandler(async (req, res) => {
  const { users, meta } = await adminService.listUsers(req.query);
  return sendResponse(res, { message: 'Users fetched', data: { users }, meta });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserStatus(
    req.user._id,
    req.params.id,
    req.body.accountStatus,
    req.ip
  );
  return sendResponse(res, { message: 'User status updated', data: { user } });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserRole(req.user._id, req.params.id, req.body.role, req.ip);
  return sendResponse(res, { message: 'User role updated', data: { user } });
});

export const getApplications = asyncHandler(async (req, res) => {
  const applications = await adminService.listInstructorApplications(req.query);
  return sendResponse(res, { message: 'Applications fetched', data: { applications } });
});

export const reviewApplication = asyncHandler(async (req, res) => {
  const application = await adminService.reviewInstructorApplication(
    req.user._id,
    req.params.id,
    req.body,
    req.ip
  );
  return sendResponse(res, { message: 'Application reviewed', data: { application } });
});

export const getCourses = asyncHandler(async (req, res) => {
  const { courses, meta } = await adminService.listAdminCourses(req.query);
  return sendResponse(res, { message: 'Courses fetched', data: { courses }, meta });
});

export const moderateCourse = asyncHandler(async (req, res) => {
  const course = await adminService.moderateCourse(req.user._id, req.params.id, req.body, req.ip);
  return sendResponse(res, { message: 'Course moderated', data: { course } });
});

export const getAuditLogs = asyncHandler(async (req, res) => {
  const { logs, meta } = await adminService.listAuditLogs(req.query);
  return sendResponse(res, { message: 'Audit logs fetched', data: { logs }, meta });
});

export const getPayments = asyncHandler(async (req, res) => {
  const { payments, meta } = await adminService.listAdminPayments(req.query);
  return sendResponse(res, { message: 'Payments fetched', data: { payments }, meta });
});


export const getCoursePreview = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminCoursePreview(req.params.id);
  return sendResponse(res, { message: 'Course preview fetched', data });
});

export const getReviews = asyncHandler(async (req, res) => {
  const { reviews, meta } = await adminService.listAdminReviews(req.query);
  return sendResponse(res, { message: 'Reviews fetched', data: { reviews }, meta });
});

export const deleteReview = asyncHandler(async (req, res) => {
  await adminService.deleteAdminReview(req.user._id, req.params.id, req.ip);
  return sendResponse(res, { message: 'Review deleted' });
});

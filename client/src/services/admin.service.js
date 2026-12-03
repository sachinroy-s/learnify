import { apiClient } from './apiClient';

export const adminService = {
  async getStats() {
    const { data } = await apiClient.get('/admin/stats');
    return data.data;
  },
  async getUsers(params = {}) {
    const { data } = await apiClient.get('/admin/users', { params });
    return { users: data.data.users, meta: data.meta };
  },
  async updateUserStatus(userId, accountStatus) {
    const { data } = await apiClient.patch(`/admin/users/${userId}/status`, { accountStatus });
    return data.data.user;
  },
  async updateUserRole(userId, role) {
    const { data } = await apiClient.patch(`/admin/users/${userId}/role`, { role });
    return data.data.user;
  },
  async getApplications(params = {}) {
    const { data } = await apiClient.get('/admin/instructor-applications', { params });
    return data.data.applications;
  },
  async reviewApplication(appId, payload) {
    const { data } = await apiClient.patch(`/admin/instructor-applications/${appId}/review`, payload);
    return data.data.application;
  },
  async getCourses(params = {}) {
    const { data } = await apiClient.get('/admin/courses', { params });
    return { courses: data.data.courses, meta: data.meta };
  },
  async getCoursePreview(courseId) {
    const { data } = await apiClient.get(`/admin/courses/${courseId}/preview`);
    return data.data;
  },
  async moderateCourse(courseId, payload) {
    const { data } = await apiClient.patch(`/admin/courses/${courseId}/moderate`, payload);
    return data.data.course;
  },
  async getReviews(params = {}) {
    const { data } = await apiClient.get('/admin/reviews', { params });
    return { reviews: data.data.reviews, meta: data.meta };
  },
  async deleteReview(reviewId) {
    await apiClient.delete(`/admin/reviews/${reviewId}`);
  },
  async getAllCategories() {
    const { data } = await apiClient.get('/categories/all');
    return data.data.categories;
  },
  async createCategory(payload) {
    const { data } = await apiClient.post('/categories', payload);
    return data.data.category;
  },
  async updateCategory(id, payload) {
    const { data } = await apiClient.patch(`/categories/${id}`, payload);
    return data.data.category;
  },
  async deleteCategory(id) {
    await apiClient.delete(`/categories/${id}`);
  },
  async getAuditLogs(params = {}) {
    const { data } = await apiClient.get('/admin/audit-logs', { params });
    return { logs: data.data.logs, meta: data.meta };
  },
  async getPayments(params = {}) {
    const { data } = await apiClient.get('/admin/payments', { params });
    return { payments: data.data.payments, meta: data.meta };
  },
};

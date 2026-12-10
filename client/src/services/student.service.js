import { apiClient } from './apiClient';

export const studentService = {
  async enrollFree(courseId) {
    const { data } = await apiClient.post('/enrollments/free', { courseId });
    return data.data.enrollment;
  },
  async checkEnrollment(courseId) {
    const { data } = await apiClient.get(`/enrollments/check/${courseId}`);
    return data.data;
  },
  async getMyLearning() {
    const { data } = await apiClient.get('/enrollments/my-learning');
    return data.data.enrollments;
  },
  async getLearningState(courseId) {
    const { data } = await apiClient.get(`/progress/${courseId}`);
    return data.data;
  },
  async getPlayableLesson(lessonId) {
    const { data } = await apiClient.get(`/lessons/${lessonId}/play`);
    return data.data.lesson;
  },
  async saveWatchPosition(courseId, lessonId, positionSeconds) {
    const { data } = await apiClient.patch(`/progress/${courseId}/position`, {
      lessonId,
      positionSeconds,
    });
    return data.data.progress;
  },
  async markLessonReachedEnd(courseId, lessonId) {
    const { data } = await apiClient.post(`/progress/${courseId}/lessons/${lessonId}/reached-end`);
    return data.data;
  },
  async toggleCompleteLesson(courseId, lessonId) {
    const { data } = await apiClient.post(`/progress/${courseId}/complete-lesson`, { lessonId });
    return data.data;
  },
  async submitReview(courseId, payload) {
    const { data } = await apiClient.post(`/courses/${courseId}/reviews`, payload);
    return data.data.review;
  },
  async getWishlist() {
    const { data } = await apiClient.get('/wishlist');
    return data.data.wishlist;
  },
  async addToWishlist(courseId) {
    await apiClient.post(`/wishlist/${courseId}`);
  },
  async removeFromWishlist(courseId) {
    await apiClient.delete(`/wishlist/${courseId}`);
  },
  async getNotifications() {
    const { data } = await apiClient.get('/notifications');
    return data.data;
  },
  async markNotificationRead(id) {
    await apiClient.patch(`/notifications/${id}/read`);
  },
  async markAllNotificationsRead() {
    await apiClient.patch('/notifications/read-all');
  },
  async getMyCertificates() {
    const { data } = await apiClient.get('/certificates/my');
    return data.data.certificates;
  },
  async downloadCertificatePdf(id) {
    const response = await apiClient.get(`/certificates/${id}/download`, {
      responseType: 'blob',
    });
    return response.data;
  },
  async verifyCertificate(certificateNumber) {
    const { data } = await apiClient.get(`/certificates/verify/${encodeURIComponent(certificateNumber)}`);
    return data.data.certificate;
  },
  async updateProfile(payload) {
    const { data } = await apiClient.patch('/users/profile', payload);
    return data.data.user;
  },
};

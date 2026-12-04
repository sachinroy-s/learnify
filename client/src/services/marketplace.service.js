import { apiClient } from './apiClient';

export const marketplaceService = {
  async getPublicStats() {
    const { data } = await apiClient.get('/stats/public');
    return data.data;
  },
  async getCategories() {
    const { data } = await apiClient.get('/categories');
    return data.data.categories;
  },
  async getFeatured() {
    const { data } = await apiClient.get('/courses/featured');
    return data.data;
  },
  async getCourses(params = {}) {
    const { data } = await apiClient.get('/courses', { params });
    return { courses: data.data.courses, meta: data.meta };
  },
  async getCourseBySlug(slug) {
    const { data } = await apiClient.get(`/courses/${slug}`);
    return data.data;
  },
  async getCourseById(courseId) {
    const { data } = await apiClient.get(`/courses/id/${courseId}`);
    return data.data.course;
  },
  async getInstructorProfile(id) {
    const { data } = await apiClient.get(`/users/instructors/${id}`);
    return data.data;
  },
  async submitContact(payload) {
    const { data } = await apiClient.post('/contact', payload);
    return data;
  },
};

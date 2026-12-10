import { apiClient } from './apiClient';

export const instructorService = {
  async apply(payload) {
    const { data } = await apiClient.post('/instructors/apply', payload);
    return data.data.application;
  },
  async getApplicationStatus() {
    const { data } = await apiClient.get('/instructors/application-status');
    return data.data.application;
  },
  async getDashboard() {
    const { data } = await apiClient.get('/instructors/dashboard');
    return data.data;
  },
  async getMyCourses() {
    const { data } = await apiClient.get('/courses/instructor/my-courses');
    return data.data.courses;
  },
  async getCourseById(courseId) {
    const { data } = await apiClient.get(`/courses/instructor/${courseId}`);
    return data.data;
  },
  async createCourse(payload) {
    const { data } = await apiClient.post('/courses', payload);
    return data.data.course;
  },
  async importYouTubeCourse(payload) {
    const { data } = await apiClient.post('/courses/instructor/import-youtube', payload);
    return data.data.course;
  },
  async updateCourse(courseId, payload) {
    const { data } = await apiClient.patch(`/courses/${courseId}`, payload);
    return data.data.course;
  },
  async deleteCourse(courseId) {
    const { data } = await apiClient.delete(`/courses/${courseId}`);
    return data;
  },
  async submitCourse(courseId) {
    const { data } = await apiClient.post(`/courses/${courseId}/submit`);
    return data.data.course;
  },
  async createSection(courseId, payload) {
    const { data } = await apiClient.post(`/sections/course/${courseId}`, payload);
    return data.data.section;
  },
  async deleteSection(sectionId) {
    await apiClient.delete(`/sections/${sectionId}`);
  },
  async reorderSections(courseId, orderedIds) {
    await apiClient.patch(`/sections/course/${courseId}/reorder`, { orderedIds });
  },
  async createLesson(sectionId, payload) {
    const { data } = await apiClient.post(`/lessons/section/${sectionId}`, payload);
    return data.data.lesson;
  },
  async updateLesson(lessonId, payload) {
    const { data } = await apiClient.patch(`/lessons/${lessonId}`, payload);
    return data.data.lesson;
  },
  async deleteLesson(lessonId) {
    await apiClient.delete(`/lessons/${lessonId}`);
  },
  async createCategory(payload) {
    const { data } = await apiClient.post('/categories', payload);
    return data.data.category;
  },
};

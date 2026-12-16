import { apiClient } from './apiClient';

export function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const paymentService = {
  async startCheckout(courseId) {
    const { data } = await apiClient.post('/payments/checkout', { courseId });
    return data.data;
  },
  async confirmCheckout(paymentId) {
    const { data } = await apiClient.post('/payments/checkout/confirm', { paymentId });
    return data.data;
  },
  async createRazorpayOrder(courseId) {
    const { data } = await apiClient.post('/payments/razorpay/order', { courseId });
    return data.data;
  },
  async verifyRazorpayPayment(payload) {
    const { data } = await apiClient.post('/payments/razorpay/verify', payload);
    return data.data;
  },
  async createOrder(courseId) {
    const { data } = await apiClient.post('/payments/create-order', { courseId });
    return data.data;
  },
  async verifyPayment(payload) {
    const { data } = await apiClient.post('/payments/verify', payload);
    return data.data;
  },
  async getMyPayments() {
    const { data } = await apiClient.get('/payments/my-payments');
    return data.data.payments;
  },
  async downloadReceiptPdf(id) {
    const response = await apiClient.get(`/payments/${id}/receipt`, {
      responseType: 'blob',
    });
    return response.data;
  },
};

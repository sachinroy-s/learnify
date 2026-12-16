import { Router } from 'express';
import { requireRole, verifyJWT } from '../../middleware/auth.middleware.js';
import {
  pdfDownloadLimiter,
  razorpayOrderLimiter,
  razorpayVerifyLimiter,
} from '../../middleware/rateLimit.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as paymentController from './payment.controller.js';

const router = Router();

router.post('/webhook', paymentController.webhook);

router.use(verifyJWT);
router.post(
  '/checkout',
  requireRole('student'),
  validate(paymentController.createOrderSchema),
  paymentController.checkout
);
router.post(
  '/checkout/confirm',
  requireRole('student'),
  validate(paymentController.confirmMockSchema),
  paymentController.confirmCheckout
);
router.post(
  '/create-order',
  requireRole('student', 'teacher'),
  validate(paymentController.createOrderSchema),
  paymentController.createOrder
);
router.post(
  '/verify',
  requireRole('student', 'teacher'),
  validate(paymentController.verifyPaymentSchema),
  paymentController.verifyPayment
);
router.post(
  '/razorpay/order',
  requireRole('student'),
  razorpayOrderLimiter,
  validate(paymentController.createOrderSchema),
  paymentController.createOrder
);
router.post(
  '/razorpay/verify',
  requireRole('student'),
  razorpayVerifyLimiter,
  validate(paymentController.verifyPaymentSchema),
  paymentController.verifyPayment
);
router.get('/my-payments', paymentController.getMyPayments);
router.get(
  '/:id/receipt',
  requireRole('student', 'admin'),
  pdfDownloadLimiter,
  paymentController.downloadReceipt
);

export default router;

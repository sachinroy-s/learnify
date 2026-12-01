import { Router } from 'express';
import { verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as paymentController from './payment.controller.js';

const router = Router();

/**
 * @openapi
 * /payments/create-order:
 *   post:
 *     tags: [Payments]
 *     summary: Create a Razorpay order for a paid course
 *     responses:
 *       201: { description: Order created }
 * /payments/verify:
 *   post:
 *     tags: [Payments]
 *     summary: Verify Razorpay signature and activate enrollment
 *     responses:
 *       200: { description: Verified }
 * /payments/webhook:
 *   post:
 *     tags: [Payments]
 *     summary: Razorpay webhook handler
 *     responses:
 *       200: { description: Received }
 * /payments/my-payments:
 *   get:
 *     tags: [Payments]
 *     summary: List current student's payment history
 *     responses:
 *       200: { description: Payment history }
 */
router.post('/webhook', paymentController.webhook);

router.use(verifyJWT);
router.post('/create-order', validate(paymentController.createOrderSchema), paymentController.createOrder);
router.post('/verify', validate(paymentController.verifyPaymentSchema), paymentController.verifyPayment);
router.get('/my-payments', paymentController.getMyPayments);

export default router;

import { Router } from 'express';
import { verifyJWT } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as paymentController from './payment.controller.js';

const router = Router();

router.post('/webhook', paymentController.webhook);

router.use(verifyJWT);
router.post('/create-order', validate(paymentController.createOrderSchema), paymentController.createOrder);
router.post('/verify', validate(paymentController.verifyPaymentSchema), paymentController.verifyPayment);
router.get('/my-payments', paymentController.getMyPayments);

export default router;

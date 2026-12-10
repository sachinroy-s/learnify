import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as paymentService from './payment.service.js';

export const createOrderSchema = {
  body: z.object({ courseId: z.string().min(1) }),
};

export const confirmMockSchema = {
  body: z.object({ paymentId: z.string().min(1) }),
};

export const verifyPaymentSchema = {
  body: z.object({
    razorpay_order_id: z.string().min(1),
    razorpay_payment_id: z.string().min(1),
    razorpay_signature: z.string().min(1),
  }),
};

export const checkout = asyncHandler(async (req, res) => {
  const data = await paymentService.startCheckout(req.user._id, req.body.courseId, req.user.role);
  return sendResponse(res, { statusCode: 201, message: 'Checkout session created', data });
});

export const confirmCheckout = asyncHandler(async (req, res) => {
  const data = await paymentService.confirmMockCheckout(req.user._id, req.body.paymentId);
  return sendResponse(res, { message: 'Payment confirmed and enrollment activated', data });
});

export const createOrder = asyncHandler(async (req, res) => {
  const data = await paymentService.createPaymentOrder(req.user._id, req.body.courseId, req.user.role);
  return sendResponse(res, { statusCode: 201, message: 'Payment order created', data });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const data = await paymentService.verifyAndFulfillPayment(req.user._id, req.body);
  return sendResponse(res, { message: 'Payment verified and enrollment activated', data });
});

export const webhook = asyncHandler(async (req, res) => {
  const sig = req.headers['x-razorpay-signature'];
  await paymentService.handleRazorpayWebhook(req.body, sig);
  return res.status(200).json({ received: true });
});

export const getMyPayments = asyncHandler(async (req, res) => {
  const payments = await paymentService.listStudentPayments(req.user._id);
  return sendResponse(res, { message: 'Payment history fetched', data: { payments } });
});

export const downloadReceipt = asyncHandler(async (req, res) => {
  const { pdfBuffer, receiptNumber } = await paymentService.getReceiptPdfForPayment(
    req.params.id,
    req.user
  );
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="Learnify-Receipt-${receiptNumber}.pdf"`
  );
  return res.status(200).send(pdfBuffer);
});

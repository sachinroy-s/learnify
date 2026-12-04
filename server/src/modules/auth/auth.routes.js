import { Router } from 'express';
import { env } from '../../config/env.js';
import { verifyJWT } from '../../middleware/auth.middleware.js';
import { authLimiter } from '../../middleware/rateLimit.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as authController from './auth.controller.js';
import {
  devLoginSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from './auth.validator.js';

const router = Router();

/**
 * @openapi
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new student account
 *     responses:
 *       201: { description: Registered }
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Log in with email and password (sets HTTP-only JWT cookies)
 *     responses:
 *       200: { description: Logged in }
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Log out and clear cookies
 *     responses:
 *       200: { description: Logged out }
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get current authenticated user
 *     responses:
 *       200: { description: Current user }
 * /auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Refresh access token
 *     responses:
 *       200: { description: Refreshed }
 * /auth/verify-email:
 *   post:
 *     tags: [Auth]
 *     summary: Verify email address
 *     responses:
 *       200: { description: Verified }
 * /auth/forgot-password:
 *   post:
 *     tags: [Auth]
 *     summary: Request password reset email
 *     responses:
 *       200: { description: Email sent }
 * /auth/reset-password:
 *   post:
 *     tags: [Auth]
 *     summary: Reset password using token
 *     responses:
 *       200: { description: Password updated }
 */
router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
if (env.NODE_ENV !== 'production') {
  router.post('/dev-login', validate(devLoginSchema), authController.devLogin);
}
router.post('/refresh', authController.refresh);
router.post('/logout', verifyJWT, authController.logout);
router.get('/me', verifyJWT, authController.getMe);
router.post('/verify-email', validate(verifyEmailSchema), authController.verifyEmail);
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), authController.resetPassword);

export default router;

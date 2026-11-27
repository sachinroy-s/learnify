import { Router } from 'express';
import mongoose from 'mongoose';
import { sendResponse } from '../utils/apiResponse.js';
import authRoutes from '../modules/auth/auth.routes.js';

const router = Router();

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Health check endpoint
 *     responses:
 *       200:
 *         description: Server is healthy
 */
router.get('/health', (req, res) => {
  const dbState = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  return sendResponse(res, {
    message: 'Learnify API is running',
    data: {
      status: 'ok',
      database: dbState,
      timestamp: new Date().toISOString(),
    },
  });
});

router.use('/auth', authRoutes);

export default router;

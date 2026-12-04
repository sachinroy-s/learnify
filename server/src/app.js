import express from 'express';
import path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { swaggerSpec } from './config/swagger.js';
import { apiLimiter } from './middleware/rateLimit.middleware.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import v1Routes from './routes/v1.routes.js';
import statsRoutes from './routes/stats.routes.js';

const app = express();

app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: env.CLIENT_URL.split(',').map((o) => o.trim()),
    credentials: true,
  })
);

app.use('/uploads', express.static(path.resolve('uploads')));

if (env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Preserve raw body for Razorpay webhook signature verification
app.use('/api/v1/payments/webhook', express.raw({ type: 'application/json' }));

// Allow larger JSON payload for dev local image upload only
app.use('/api/v1/media/local-upload', express.json({ limit: '10mb' }));

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(cookieParser());
app.use(mongoSanitize());

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/stats', apiLimiter, statsRoutes);
app.use('/api/v1', apiLimiter, v1Routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;

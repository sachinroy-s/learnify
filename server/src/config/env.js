import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGO_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/learnify'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  JWT_ACCESS_SECRET: z.string().min(16).default('learnify_dev_access_secret_key_change_in_prod'),
  JWT_REFRESH_SECRET: z.string().min(16).default('learnify_dev_refresh_secret_key_change_in_prod'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  RAZORPAY_KEY_ID: z.string().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(''),
  PAYMENT_PROVIDER: z.enum(['mock', 'razorpay']).default('mock'),
  YOUTUBE_API_KEY: z.string().optional().default(''),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().optional().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  EMAIL_FROM: z.string().default('noreply@learnify.dev'),
  DEV_ADMIN_EMAIL: z.string().optional().default('admin@learnify.dev'),
  DEV_ADMIN_PASSWORD: z.string().optional().default('Admin@12345'),
  DEV_TEACHER_EMAIL: z.string().optional().default('teacher@learnify.dev'),
  DEV_TEACHER_PASSWORD: z.string().optional().default('Teacher@12345'),
  DEV_STUDENT_EMAIL: z.string().optional().default('student@learnify.dev'),
  DEV_STUDENT_PASSWORD: z.string().optional().default('Student@12345'),
  LEARNIFY_LIBRARY_EMAIL: z.string().optional().default('library@learnify.dev'),
  LEARNIFY_LIBRARY_PASSWORD: z.string().optional().default('Library@12345'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

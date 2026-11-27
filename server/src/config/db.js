import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connect to MongoDB with sensible timeout defaults.
 */
export async function connectDB() {
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
  });
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
}

/**
 * Gracefully close MongoDB connection.
 */
export async function disconnectDB() {
  await mongoose.connection.close();
}

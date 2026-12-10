import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured in server/.env');
  }
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 45000,
  });
  console.log(`[DB] MongoDB connected: ${conn.connection.host} / ${conn.connection.name}`);
  return conn;
}

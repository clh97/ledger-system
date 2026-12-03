/**
 * MongoDB connection setup and initialization.
 * Uses Mongoose to manage schemas and database operations.
 */

import mongoose from 'mongoose';
import { config } from './config';
import { logger } from './utils/logger';

let isConnected = false;

/**
 * Connect to MongoDB using the configured URI.
 * Sets up connection event listeners for diagnostics.
 */
export async function connectDb(): Promise<void> {
  if (isConnected) {
    logger.debug('Database already connected');
    return;
  }

  try {
    logger.info(`Connecting to MongoDB at ${config.mongoUri}`);

    await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    isConnected = true;
    logger.info('MongoDB connected successfully');

    mongoose.connection.on('disconnected', () => {
      isConnected = false;
      logger.warn('MongoDB connection lost');
    });

    mongoose.connection.on('error', (err: unknown) => {
      logger.error('MongoDB connection error', err);
    });
  } catch (error) {
    isConnected = false;
    logger.error('Failed to connect to MongoDB', error);
    throw error;
  }
}

/**
 * Close the database connection gracefully.
 */
export async function disconnectDb(): Promise<void> {
  if (!isConnected) {
    return;
  }

  try {
    await mongoose.disconnect();
    isConnected = false;
    logger.info('MongoDB disconnected');
  } catch (error) {
    logger.error('Error disconnecting from MongoDB', error);
    throw error;
  }
}

/**
 * Check if the database connection is active.
 */
export function isDbConnected(): boolean {
  return isConnected && mongoose.connection.readyState === 1;
}

export default mongoose;

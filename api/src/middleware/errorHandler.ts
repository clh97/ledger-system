/**
 * Centralized error handling middleware.
 * Maps domain errors to HTTP status codes and consistent response format.
 */

import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { MongooseError } from 'mongoose';
import { logger } from '../utils/logger';

export interface ApiError {
  code: string;
  message: string;
  statusCode: number;
  details?: unknown;
}

class AppError extends Error implements ApiError {
  code: string;
  statusCode: number;
  details?: unknown;

  constructor(code: string, message: string, statusCode: number, details?: unknown) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function createAppError(
  code: string,
  message: string,
  statusCode: number = 500,
  details?: unknown
): AppError {
  return new AppError(code, message, statusCode, details);
}

/**
 * Express error handling middleware.
 * Should be mounted AFTER all other middleware and routes.
 */
export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'An unexpected error occurred';
  let details: unknown;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Request validation failed';
    details = err.issues;
  } else if (err instanceof Error && 'name' in err && err.name === 'MongoServerError') {
    const mongoErr = err as Error & { code?: number; keyPattern?: Record<string, unknown> };
    if (mongoErr.code === 11000) {
      statusCode = 409;
      code = 'DUPLICATE_ENTRY';
      message = 'A record with this value already exists';
      const field = mongoErr.keyPattern ? Object.keys(mongoErr.keyPattern)[0] : undefined;
      details = field ? { field } : undefined;
    } else {
      statusCode = 500;
      code = 'DATABASE_ERROR';
      message = 'Database operation failed';
    }
  } else if (err instanceof MongooseError) {
    // Handle Mongoose-specific errors
    if ('name' in err && err.name === 'CastError') {
      statusCode = 400;
      code = 'INVALID_ID';
      message = 'Invalid document ID format';
    } else if ('name' in err && err.name === 'ValidationError') {
      statusCode = 400;
      code = 'VALIDATION_ERROR';
      message = 'Database validation failed';
      details = Object.values((err as any).errors).map((e: any) => ({
        field: e.path,
        message: e.message,
      }));
    } else if ('name' in err && err.name === 'MongoServerError') {
      const mongoErr = err as any;
      if (mongoErr.code === 11000) {
        // Duplicate key error
        statusCode = 409;
        code = 'DUPLICATE_ENTRY';
        message = 'A record with this value already exists';
        const field = Object.keys(mongoErr.keyPattern)[0];
        details = { field };
      } else {
        statusCode = 500;
        code = 'DATABASE_ERROR';
        message = 'Database operation failed';
      }
    } else {
      logger.error(`Mongoose error: ${(err as Error).message}`, err);
      statusCode = 500;
      code = 'DATABASE_ERROR';
      message = 'Database operation failed';
    }
  } else if (err instanceof Error) {
    logger.error(`Unhandled error: ${err.message}`, err);
    message = err.message;
  } else {
    logger.error('Unhandled error of unknown type', err);
  }

  const response: Record<string, unknown> = {
    error: {
      code,
      message,
      timestamp: new Date().toISOString(),
    },
  };

  if (details) {
    (response.error as Record<string, unknown>).details = details;
  }

  res.status(statusCode).json(response);
};

export { AppError };

/**
 * Centralized error handling middleware.
 * Maps domain errors to HTTP status codes and consistent response format.
 */

import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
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

/**
 * Request validation middleware using Zod schemas.
 */

import { Request, Response, NextFunction } from 'express';
import { ZodError, ZodSchema } from 'zod';
import { createAppError } from './errorHandler';

/**
 * Middleware factory to validate request body against a Zod schema.
 */
export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const validated = schema.parse(req.body);
      req.body = validated;
      next();
    } catch (error) {
      next(createAppError('VALIDATION_ERROR', 'Invalid request body', 400, error));
    }
  };
}

/**
 * Middleware factory to validate query parameters against a Zod schema.
 */
export function validateQuery(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const validated = schema.parse(req.query);

      const currentQuery = req.query as Record<string, unknown>;
      const nextQuery = validated as Record<string, unknown>;

      for (const key of Object.keys(currentQuery)) {
        delete currentQuery[key];
      }

      Object.assign(currentQuery, nextQuery);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(createAppError('VALIDATION_ERROR', 'Invalid query parameters', 400, error.issues));
        return;
      }

      next(error);
    }
  };
}

/**
 * Middleware factory to validate path parameters against a Zod schema.
 */
export function validateParams(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const validated = schema.parse(req.params);
      req.params = validated as Record<string, string>;
      next();
    } catch (error) {
      next(createAppError('VALIDATION_ERROR', 'Invalid path parameters', 400, error));
    }
  };
}

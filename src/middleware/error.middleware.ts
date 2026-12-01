import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';
import type { ValidationErrorDetail } from '../utils/AppError.js';

interface PostgresErrorLike extends Error {
  code?: string;
}

const formatZodIssues = (error: ZodError): ValidationErrorDetail[] =>
  error.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));

export const notFoundHandler = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors: formatZodIssues(err),
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      success: false,
      message: 'Invalid JSON payload',
    });
    return;
  }

  if (err instanceof Error) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
      res.status(401).json({
        success: false,
        message: 'Unauthorized: invalid or expired token',
      });
      return;
    }

    const pgErr = err as PostgresErrorLike;
    if (pgErr.code === '23505') {
      res.status(409).json({
        success: false,
        message: 'Resource already exists',
      });
      return;
    }

    if (
      pgErr.code === '22P02' ||
      pgErr.code === '23503' ||
      pgErr.code === '23514'
    ) {
      res.status(400).json({
        success: false,
        message: 'Invalid request data',
      });
      return;
    }
  }

  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal Server Error',
  });
};

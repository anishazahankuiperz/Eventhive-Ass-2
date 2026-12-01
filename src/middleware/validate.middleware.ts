import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import type { AnyZodObject } from 'zod';
import { AppError } from '../utils/AppError.js';
import type { ValidationErrorDetail } from '../utils/AppError.js';

const mapZodErrors = (error: ZodError): ValidationErrorDetail[] =>
  error.issues.map((issue) => {
    const pathWithoutRoot = issue.path.slice(1);
    const field = pathWithoutRoot.join('.') || String(issue.path[0] ?? 'body');
    return {
      field,
      message: issue.message,
    };
  });

export const validate = (schema: AnyZodObject) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!result.success) {
      next(new AppError('Validation Error', 400, mapZodErrors(result.error)));
      return;
    }

    if (result.data.body !== undefined) {
      req.body = result.data.body;
    }

    next();
  };
};

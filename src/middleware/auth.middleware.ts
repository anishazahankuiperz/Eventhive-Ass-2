import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "../types/express.js";
import { AppError } from "../utils/AppError.js";
import { verifyToken } from "../utils/jwt.js";

const extractToken = (authHeader?: string): string | null => {
  if (!authHeader || typeof authHeader !== "string") {
    return null;
  }

  const trimmed = authHeader.trim();
  if (!trimmed) {
    return null;
  }

  if (/^Bearer\s+/i.test(trimmed)) {
    const token = trimmed.replace(/^Bearer\s+/i, "").trim();
    return token.length > 0 ? token : null;
  }

  return trimmed;
};

export const authenticate = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  const token = extractToken(req.headers.authorization);

  if (!token) {
    next(new AppError("Unauthorized: authentication token is required", 401));
    return;
  }

  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch {
    next(new AppError("Unauthorized: invalid or expired token", 401));
  }
};

export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError("Unauthorized: authentication required", 401));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          "Forbidden: you do not have permission to perform this action",
          403,
        ),
      );
      return;
    }

    next();
  };
};

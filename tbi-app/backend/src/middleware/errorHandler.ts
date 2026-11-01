import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
  details?: unknown;
}

export const errorHandler = (
  err: AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    error: {
      code: err.code || undefined,
      message,
      statusCode,
      details: err.details || ((err as any).lockedUntil ? { lockedUntil: (err as any).lockedUntil } : undefined),
      timestamp: new Date().toISOString(),
    },
  });
};

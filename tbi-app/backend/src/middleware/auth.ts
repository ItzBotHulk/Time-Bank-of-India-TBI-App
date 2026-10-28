import { Request, Response, NextFunction } from 'express';

export type UserRole = 'senior' | 'family' | 'volunteer' | 'unit_admin' | 'trust_admin';

export interface AuthenticatedUser {
  id: string;
  name: string;
  role: UserRole;
  unitId: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

/**
 * Mock Auth Middleware: Reads mock user from header `x-mock-user-id` or bearer token.
 * Defaults to demo volunteer (Riya) for prototype ease of testing.
 */
export const mockAuthMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const mockUserId = (req.headers['x-mock-user-id'] as string) || 'u-vol-1';
  const mockRole = (req.headers['x-mock-role'] as UserRole) || 'volunteer';
  const mockUnitId = (req.headers['x-mock-unit-id'] as string) || 'unit-jaipur-1';

  req.user = {
    id: mockUserId,
    name: mockRole === 'senior' ? 'Asha Devi' : mockRole === 'volunteer' ? 'Riya Sharma' : 'Unit Coordinator',
    role: mockRole,
    unitId: mockUnitId,
  };

  next();
};

/**
 * Role Check Middleware: Enforces endpoint authorization based on user role.
 */
export const requireRole = (allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: {
          message: `Access denied. Requires one of roles: [${allowedRoles.join(', ')}]`,
          statusCode: 403,
          timestamp: new Date().toISOString(),
        },
      });
    }
    next();
  };
};

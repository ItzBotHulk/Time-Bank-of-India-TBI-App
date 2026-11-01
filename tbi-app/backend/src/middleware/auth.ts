import { Request, Response, NextFunction } from 'express';
import { dataStore } from '../data/store';
import { MobileRole, UserRole } from '../models/types';

export { UserRole, MobileRole };

export interface AuthenticatedUser {
  id: string;
  name: string;
  role: UserRole;
  roles?: MobileRole[];
  activeRole?: UserRole;
  unitId: string;
  pincode?: string;
  locality?: string;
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
 * Mock Auth Middleware: Reads mock user from header `x-mock-user-id`, Bearer token, or defaults.
 * Defaults to demo volunteer (Riya) for prototype ease of testing.
 * NOTE: Demo auth only; not secure for production.
 */
export const mockAuthMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let mockUserId = req.headers['x-mock-user-id'] as string;

  // Extract from Bearer token: mock-jwt-token-{userId}-{timestamp}
  const authHeader = req.headers.authorization;
  if (!mockUserId && authHeader && authHeader.startsWith('Bearer mock-jwt-token-')) {
    const parts = authHeader.replace('Bearer mock-jwt-token-', '').split('-');
    if (parts.length >= 2) {
      // parts is like ["u", "vol", "1", "123456789"] or ["u", "user", "123456", "789"]
      const timestamp = parts[parts.length - 1];
      const extractedUserId = authHeader.slice('Bearer mock-jwt-token-'.length, authHeader.length - timestamp.length - 1);
      if (extractedUserId) {
        mockUserId = extractedUserId;
      }
    }
  }

  if (!mockUserId) {
    mockUserId = 'u-vol-1';
  }

  const userInStore = dataStore.getUserById(mockUserId);

  const headerRole = req.headers['x-mock-role'] as UserRole;
  const headerUnitId = req.headers['x-mock-unit-id'] as string;

  const effectiveRole = headerRole || userInStore?.activeRole || userInStore?.role || 'volunteer';
  const effectiveUnitId = headerUnitId || userInStore?.unitId || 'unit-jaipur-1';

  req.user = {
    id: mockUserId,
    name: userInStore?.name || (effectiveRole === 'senior' ? 'Asha Devi' : effectiveRole === 'volunteer' ? 'Riya Sharma' : 'Unit Coordinator'),
    role: effectiveRole,
    roles: userInStore?.roles || (['senior', 'volunteer', 'family'].includes(effectiveRole) ? [effectiveRole as MobileRole] : []),
    activeRole: userInStore?.activeRole || effectiveRole,
    unitId: effectiveUnitId,
    pincode: userInStore?.pincode,
    locality: userInStore?.locality,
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

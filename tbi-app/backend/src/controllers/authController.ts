import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService';
import { PinService } from '../services/pinService';
import { dataStore } from '../data/store';
import { MobileRole, UserRole } from '../models/types';

export class AuthController {
  public static async sendOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const { phone } = req.body;
      const result = AuthService.sendOtp(phone);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  public static async verifyOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const { phone, otp, role } = req.body;
      const result = AuthService.verifyOtp(phone, otp, role);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  public static async getMe(req: Request, res: Response) {
    const userId = req.user?.id || 'u-vol-1';
    const storeUser = dataStore.getUserById(userId);

    const userProfile = storeUser
      ? PinService.sanitizeUser(storeUser)
      : {
          ...req.user,
          roles: req.user?.roles || (req.user?.role ? [req.user.role] : ['volunteer']),
          activeRole: req.user?.activeRole || req.user?.role || 'volunteer',
        };

    res.json({
      success: true,
      user: userProfile,
    });
  }

  public static async setPin(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: { message: 'Authentication required to set PIN', statusCode: 401 },
        });
      }
      const { pin } = req.body;
      const result = PinService.setPin(userId, pin);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  public static async updateConsent(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id || 'u-sen-1';
      const { consentShareVisitsWithFamily } = req.body;
      const user = dataStore.getUserById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: { message: 'User not found', statusCode: 404 },
        });
      }
      user.consentShareVisitsWithFamily = !!consentShareVisitsWithFamily;
      res.json({
        success: true,
        consentShareVisitsWithFamily: user.consentShareVisitsWithFamily,
      });
    } catch (err) {
      next(err);
    }
  }

  public static async loginWithPin(req: Request, res: Response, next: NextFunction) {
    try {
      const { phone, pin } = req.body;
      const result = PinService.loginWithPin(phone, pin);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  public static async switchActiveRole(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: { message: 'Authentication required', statusCode: 401 },
        });
      }
      const targetRole = (req.body.role || req.body.activeRole) as MobileRole;
      if (!targetRole) {
        return res.status(400).json({
          success: false,
          error: { message: 'Target role is required', statusCode: 400 },
        });
      }
      const updatedUser = AuthService.switchActiveRole(userId, targetRole);
      res.json({ success: true, data: PinService.sanitizeUser(updatedUser) });
    } catch (err) {
      next(err);
    }
  }

  public static async removePin(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: { message: 'Authentication required to remove PIN', statusCode: 401 },
        });
      }
      const result = PinService.removePin(userId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  public static async addRole(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      const { role } = req.body;
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: { message: 'Authentication required', statusCode: 401 },
        });
      }
      const user = dataStore.getUserById(userId);
      if (!user) {
        return res.status(404).json({ success: false, error: { message: 'User not found' } });
      }
      if (role === 'unit_admin' || role === 'trust_admin') {
        return res.status(403).json({ success: false, error: { message: 'Admin roles cannot be added to mobile user' } });
      }
      const rawRoles = user.roles || (user.role ? [user.role] : ['volunteer']);
      const currentRoles: MobileRole[] = rawRoles.filter((r): r is MobileRole => r !== 'unit_admin' && r !== 'trust_admin');
      if (!currentRoles.includes(role as MobileRole)) {
        currentRoles.push(role as MobileRole);
      }
      dataStore.updateUser(userId, { roles: currentRoles });
      res.json({ success: true, data: PinService.sanitizeUser(user) });
    } catch (err) {
      next(err);
    }
  }

  public static async removeRole(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      const { role } = req.body;
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: { message: 'Authentication required', statusCode: 401 },
        });
      }
      const user = dataStore.getUserById(userId);
      if (!user) {
        return res.status(404).json({ success: false, error: { message: 'User not found' } });
      }
      const rawRoles = user.roles || (user.role ? [user.role] : ['volunteer']);
      const currentRoles: MobileRole[] = rawRoles.filter((r): r is MobileRole => r !== 'unit_admin' && r !== 'trust_admin');
      if (currentRoles.length <= 1) {
        return res.status(400).json({
          success: false,
          error: { message: 'At least one role is required. The last role cannot be removed.', statusCode: 400 },
        });
      }
      const filtered: MobileRole[] = currentRoles.filter((r) => r !== role);
      let activeRole = user.activeRole;
      if (activeRole === role) {
        activeRole = filtered[0];
      }
      dataStore.updateUser(userId, { roles: filtered, activeRole, role: activeRole });
      res.json({ success: true, data: PinService.sanitizeUser(user) });
    } catch (err) {
      next(err);
    }
  }
}

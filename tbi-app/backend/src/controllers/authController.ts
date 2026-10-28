import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService';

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
    res.json({
      success: true,
      user: req.user,
    });
  }
}

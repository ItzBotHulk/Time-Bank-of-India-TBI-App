import { Request, Response, NextFunction } from 'express';
import { TrustedCircleService } from '../services/trustedCircleService';

export class TrustedCircleController {
  public static async getCircle(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id || 'u-sen-1';
      const result = TrustedCircleService.getCircle(userId);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  public static async addContact(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id || 'u-sen-1';
      const result = TrustedCircleService.addContact(userId, req.body);
      res.status(201).json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  public static async updateContact(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id || 'u-sen-1';
      const { id } = req.params;
      const result = TrustedCircleService.updateContact(userId, id, req.body);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  public static async removeContact(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id || 'u-sen-1';
      const { id } = req.params;
      const result = TrustedCircleService.removeContact(userId, id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
}

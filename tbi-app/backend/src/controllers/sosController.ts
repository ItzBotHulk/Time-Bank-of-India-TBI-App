import { Request, Response, NextFunction } from 'express';
import { SosService } from '../services/sosService';

export class SosController {
  public static async trigger(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id || req.body.userId || 'u-vol-1';
      const { location } = req.body;
      const result = SosService.triggerAlert(userId, location);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }
}

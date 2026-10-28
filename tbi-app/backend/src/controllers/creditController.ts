import { Request, Response, NextFunction } from 'express';
import { CreditService } from '../services/creditService';

export class CreditController {
  public static async getWallet(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req.query.userId as string) || req.user?.id || 'u-vol-1';
      const wallet = CreditService.getWalletSummary(userId);
      res.json({ success: true, data: wallet });
    } catch (err) {
      next(err);
    }
  }

  public static async gift(req: Request, res: Response, next: NextFunction) {
    try {
      const fromUserId = req.user?.id || 'u-vol-1';
      const { toUserId, hours, description } = req.body;

      if (!toUserId || !hours) {
        return res.status(400).json({
          success: false,
          error: { message: 'toUserId and hours are required fields.', statusCode: 400 },
        });
      }

      const result = CreditService.giftCredits(fromUserId, toUserId, Number(hours), description);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}

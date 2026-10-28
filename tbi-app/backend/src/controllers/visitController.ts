import { Request, Response, NextFunction } from 'express';
import { VisitService } from '../services/visitService';

export class VisitController {
  public static async checkIn(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { code } = req.body;
      const visit = VisitService.checkIn(id, code);
      res.json({ success: true, data: visit });
    } catch (err) {
      next(err);
    }
  }

  public static async checkOut(req: Request, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (user && user.role !== 'volunteer' && user.role !== 'unit_admin' && user.role !== 'trust_admin') {
        return res.status(403).json({
          success: false,
          error: {
            message: 'Access denied: Only volunteers or administrators can check out visits and save hours.',
            statusCode: 403,
          },
        });
      }

      const { id } = req.params;
      const { notes, rating, durationMinutes } = req.body;
      const result = VisitService.completeVisitAndAwardCredits({
        visitId: id,
        notes,
        rating,
        durationMinutes,
      });
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  public static async rate(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { rating } = req.body;
      const visit = VisitService.completeVisitAndAwardCredits({
        visitId: id,
        rating: Number(rating),
      });
      res.json({ success: true, data: visit });
    } catch (err) {
      next(err);
    }
  }

  public static async reportConcern(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { notes } = req.body;
      if (!notes) {
        return res.status(400).json({
          success: false,
          error: { message: 'Notes are required when reporting a concern.', statusCode: 400 },
        });
      }
      const visit = VisitService.reportConcern(id, notes);
      res.json({ success: true, data: visit });
    } catch (err) {
      next(err);
    }
  }
}

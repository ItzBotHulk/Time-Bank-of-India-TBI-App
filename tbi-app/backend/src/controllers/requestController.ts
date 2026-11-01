import { Request, Response, NextFunction } from 'express';
import { RequestService } from '../services/requestService';

export class RequestController {
  public static async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const { status, seniorId, volunteerId } = req.query;
      const requests = RequestService.getAll({
        status: status as string,
        seniorId: seniorId as string,
        volunteerId: volunteerId as string,
        currentUserRole: req.user?.role,
      });
      res.json({ success: true, data: requests });
    } catch (err) {
      next(err);
    }
  }

  public static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const request = RequestService.getById(id);
      res.json({ success: true, data: request });
    } catch (err) {
      next(err);
    }
  }

  public static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const { service, date, time, notes, location, seniorId } = req.body;
      if (!service || !date || !time) {
        return res.status(400).json({
          success: false,
          error: { message: 'Service, date, and time are required fields.', statusCode: 400 },
        });
      }

      const userId = seniorId || req.user?.id || 'u-sen-1';
      const created = RequestService.create({
        seniorId: userId,
        requestedBy: req.user?.id || userId,
        service,
        date,
        time,
        notes,
        location,
      });

      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }

  public static async accept(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const volunteerId = req.user?.id || 'u-vol-1';
      const result = RequestService.accept(id, volunteerId);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  public static async cancel(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const result = RequestService.cancel(id);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}

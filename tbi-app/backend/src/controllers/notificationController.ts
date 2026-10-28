import { Request, Response, NextFunction } from 'express';
import { dataStore } from '../data/store';

export class NotificationController {
  public static async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req.query.userId as string) || req.user?.id || 'u-vol-1';
      const notifications = dataStore.getNotifications(userId);
      res.json({ success: true, data: notifications });
    } catch (err) {
      next(err);
    }
  }

  public static async markAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const updated = dataStore.markNotificationAsRead(id);
      if (!updated) {
        return res.status(404).json({
          success: false,
          error: { message: `Notification ${id} not found.`, statusCode: 404 },
        });
      }
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
}

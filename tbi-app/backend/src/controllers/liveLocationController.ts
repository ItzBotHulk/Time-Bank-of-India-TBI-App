import { Request, Response, NextFunction } from 'express';
import {
  LiveLocationService,
  LiveLocationRateLimitError,
} from '../services/liveLocationService';

export class LiveLocationController {
  /**
   * POST /visits/:id/location
   * Records volunteer's latest live location for an active visit.
   * Rate limited, validates active visit, rounds coordinates to 4 decimals.
   */
  public static async updateLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const visitId = req.params.id;
      const volunteerId = req.user?.id || 'u-vol-1';
      const { lat, lng, source } = req.body;

      if (lat === undefined || lng === undefined) {
        res.status(400).json({
          success: false,
          error: 'Missing required parameters: lat and lng are required.',
        });
        return;
      }

      const location = LiveLocationService.updateLocation(
        visitId,
        volunteerId,
        Number(lat),
        Number(lng),
        source === 'device' ? 'device' : 'simulated'
      );

      res.json({
        success: true,
        message: 'Location updated successfully (simulated/in-memory only).',
        location: {
          visitId: location.visitId,
          lat: location.lat,
          lng: location.lng,
          updatedAt: location.updatedAt,
          source: location.source,
        },
      });
    } catch (err: any) {
      if (err instanceof LiveLocationRateLimitError || err?.status === 429) {
        res.status(429).json({
          success: false,
          error: err.message,
        });
        return;
      }
      if (
        err?.message?.includes('not found') ||
        err?.message?.includes('only active') ||
        err?.message?.includes('Unauthorized') ||
        err?.message?.includes('Invalid coordinates')
      ) {
        res.status(400).json({
          success: false,
          error: err.message,
        });
        return;
      }
      next(err);
    }
  }

  /**
   * GET /admin/live-visits
   * Returns list of active visits for the admin's unit (or all units for trust admin).
   * Masks senior exact address and volunteer/senior full names.
   * Records an access log.
   */
  public static async getLiveVisits(req: Request, res: Response, next: NextFunction) {
    try {
      const adminUser = {
        id: req.user?.id || 'u-adm-1',
        name: req.user?.name || 'Jaipur Admin',
        role: req.user?.role || 'unit_admin',
        unitId: req.user?.unitId || 'unit-jaipur-1',
      };

      const result = LiveLocationService.getLiveVisits(adminUser);
      res.json({
        success: true,
        ...result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /admin/live-visits/:id/nudge
   * Sends a check-in push notification to the volunteer.
   * Records an access log.
   */
  public static async sendNudge(req: Request, res: Response, next: NextFunction) {
    try {
      const visitId = req.params.id;
      const adminUser = {
        id: req.user?.id || 'u-adm-1',
        name: req.user?.name || 'Jaipur Admin',
        unitId: req.user?.unitId || 'unit-jaipur-1',
      };

      const result = LiveLocationService.sendNudge(adminUser, visitId);
      res.json(result);
    } catch (err: any) {
      if (err?.message?.includes('not found')) {
        res.status(404).json({
          success: false,
          error: err.message,
        });
        return;
      }
      next(err);
    }
  }

  /**
   * GET /admin/live-visits/log
   * Returns live map access audit logs scoped to the admin's unit or trust-wide.
   */
  public static async getAccessLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const adminUser = {
        id: req.user?.id || 'u-adm-1',
        role: req.user?.role || 'unit_admin',
        unitId: req.user?.unitId || 'unit-jaipur-1',
      };

      const logs = LiveLocationService.getAccessLogs(adminUser);
      res.json({
        success: true,
        logs,
      });
    } catch (err) {
      next(err);
    }
  }
}

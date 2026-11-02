import { Request, Response, NextFunction } from 'express';
import { VerificationService } from '../services/verificationService';
import { dataStore } from '../data/store';
import { LiveLocationService } from '../services/liveLocationService';

export class VerificationController {
  // ==========================================
  // APPLICANT ENDPOINTS
  // ==========================================

  public static async startDigiLocker(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id || 'u-vol-1';
      const result = VerificationService.startDigiLocker(userId);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  public static async completeDigiLocker(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id || 'u-vol-1';
      const result = VerificationService.completeDigiLocker(userId, req.body);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  public static async submit(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id || 'u-vol-1';
      const result = VerificationService.submitManualVerification(userId, req.body);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  public static async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id || 'u-vol-1';
      const result = VerificationService.getUserVerification(userId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // ADMIN ENDPOINTS (SCOPED)
  // ==========================================

  public static async getAdminQueue(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'Authentication required', statusCode: 401 },
        });
      }
      const { status, unitId } = req.query;
      const result = VerificationService.getAdminQueue(req.user, {
        status: status as string,
        unitId: unitId as string,
      });
      res.json({ success: true, data: result, count: result.length });
    } catch (err) {
      next(err);
    }
  }

  public static async getAdminRecordById(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'Authentication required', statusCode: 401 },
        });
      }
      const { id } = req.params;
      const result = VerificationService.getAdminRecordById(req.user, id);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  public static async revealDocument(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'Authentication required', statusCode: 401 },
        });
      }
      const { id, docId } = req.params;
      const { reason } = req.body;
      const result = VerificationService.revealDocument(req.user, id, docId, reason);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  public static async makeDecision(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'Authentication required', statusCode: 401 },
        });
      }
      const { id } = req.params;
      const result = VerificationService.makeDecision(req.user, id, req.body);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  public static async getLogs(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'Authentication required', statusCode: 401 },
        });
      }
      const { id } = req.params;
      const result = VerificationService.getLogs(req.user, id);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  public static async resetDemo(req: Request, res: Response) {
    dataStore.reset();
    LiveLocationService.resetDemo();
    res.json({
      success: true,
      message: 'Demo baseline data successfully restored and ephemeral files cleared.',
    });
  }
}


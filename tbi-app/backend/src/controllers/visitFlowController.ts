import { Request, Response, NextFunction } from 'express';
import { VisitFlowService } from '../services/visitFlowService';
import { dataStore } from '../data/store';

/**
 * Visit Flow Controller (Backend Stubs)
 *
 * TODO: PRODUCTION READINESS ROADMAP (For TBI Trust Deployment):
 * 1. Server-Generated Cryptographic OTP: Replace mock generation with crypto.randomInt CSPRNG.
 * 2. OTP Expiry & Attempt Limit with Redis: Atomic rate limiting and distributed lockout across clusters.
 * 3. Hashed OTP Storage: Store only bcrypt / argon2 hashes of OTPs in database; never store raw plaintext.
 * 4. Geofencing / Location Verification: Verify volunteer device GPS is within 100m of senior's address at arrival.
 * 5. Turn-by-Turn Directions API: Server-side routing via Google Maps / OpenStreetMap Directions API with traffic.
 * 6. Multi-channel Notification Delivery: Real-time SMS via DLTSMS gateway, WhatsApp Business API, and FCM push notifications.
 * 7. Feature Phone & Non-Smartphone Fallback: Interactive Voice Response (IVR) or Unit Admin telephone fallback for seniors without smartphones.
 * 8. Tamper-evident Audit Logging: Append-only ledger recording all state transitions, verification attempts, and caller IPs per DPDP Act.
 */
export class VisitFlowController {
  /**
   * POST /visits/:id/start-route
   * Transition: accepted -> on_the_way
   */
  public static async startRoute(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const visit = VisitFlowService.startRoute(id);
      res.json({
        success: true,
        data: visit,
        mockNotice: 'Volunteer started travel towards senior',
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: { message: err.message || 'Failed to start route', statusCode: 400 },
      });
    }
  }

  /**
   * POST /visits/:id/arrive
   * Transition: on_the_way -> arrived
   */
  public static async arrive(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const visit = VisitFlowService.arrive(id);
      res.json({
        success: true,
        data: visit,
        mockNotice: 'Demo simulated arrival (no GPS tracking in prototype)',
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: { message: err.message || 'Failed to record arrival', statusCode: 400 },
      });
    }
  }

  /**
   * GET /visits/:id/otp
   * Authorization: Senior Citizen and Consenting Family Members ONLY.
   * Explicitly blocks Volunteers to prevent self-check-in fraud.
   */
  public static async getOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const user = req.user;

      // 1. Explicit Volunteer Check: Volunteer must NEVER read OTP
      if (!user || user.role === 'volunteer') {
        return res.status(403).json({
          success: false,
          error: {
            message: 'Access denied: Volunteers cannot read the senior check-in OTP.',
            statusCode: 403,
          },
        });
      }

      const visit = dataStore.getVisitById(id);
      if (!visit) {
        return res.status(404).json({
          success: false,
          error: { message: `Visit '${id}' not found.`, statusCode: 404 },
        });
      }

      // 2. Family Consent Check: Family member may only view if senior granted DPDP consent
      if (user.role === 'family') {
        const senior = dataStore.getUserById(visit.seniorId);
        if (senior && senior.consentShareVisitsWithFamily === false) {
          return res.status(403).json({
            success: false,
            error: {
              message: 'Access denied: Senior citizen has not consented to share OTP with family members.',
              statusCode: 403,
            },
          });
        }
      }

      // If no OTP yet exists or it has expired, generate a fresh one
      let otpCode = visit.checkInCode;
      let expiresAt = visit.otpExpiresAt;
      if (!otpCode || (expiresAt && new Date() > new Date(expiresAt))) {
        const generated = VisitFlowService.generateOtp(id);
        otpCode = generated.otp;
        expiresAt = generated.expiresAt;
      }

      res.json({
        success: true,
        data: {
          visitId: visit.id,
          otp: otpCode,
          expiresAt,
          seniorId: visit.seniorId,
          seniorName: visit.seniorName,
        },
        mockNotice: 'Demo OTP generation (mock delivery)',
      });
    } catch (err: any) {
      next(err);
    }
  }

  /**
   * POST /visits/:id/verify-otp
   * Transition: arrived -> in_progress
   */
  public static async verifyOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { otp, code } = req.body;
      const inputCode = otp || code;

      if (!inputCode) {
        return res.status(400).json({
          success: false,
          error: { message: 'OTP code is required.', statusCode: 400 },
        });
      }

      const result = VisitFlowService.verifyOtp(id, inputCode);
      res.json({
        success: true,
        data: result.visit,
        checkInAt: result.visit.checkInAt,
        mockNotice: 'Check-in time recorded at OTP verification moment',
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: { message: err.message || 'OTP verification failed', statusCode: 400 },
      });
    }
  }

  /**
   * POST /visits/:id/cancel
   * Transition: accepted | on_the_way | arrived -> cancelled
   * Allowed ONLY before 'in_progress'.
   */
  public static async cancel(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      const visit = VisitFlowService.cancel(id, reason);
      res.json({
        success: true,
        data: visit,
        mockNotice: 'Visit cancelled before in_progress',
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: { message: err.message || 'Failed to cancel visit', statusCode: 400 },
      });
    }
  }
}

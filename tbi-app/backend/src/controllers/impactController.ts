import { Request, Response } from 'express';
import { ImpactService } from '../services/impactService';
import { BadgeService } from '../services/badgeService';
import { CertificateService } from '../services/certificateService';
import { ThankYouNoteService } from '../services/thankYouNoteService';
import { AdminImpactService } from '../services/adminImpactService';

export class ImpactController {
  public static async getImpact(req: Request, res: Response) {
    try {
      const userId = req.user?.id || 'u-vol-1';
      const stats = ImpactService.getUserImpactStats(userId);
      return res.json({ success: true, stats });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  public static async getBadges(req: Request, res: Response) {
    try {
      const userId = req.user?.id || 'u-vol-1';
      const result = BadgeService.getUserBadges(userId);
      return res.json({ success: true, ...result });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  public static async getCertificate(req: Request, res: Response) {
    try {
      const userId = req.user?.id || 'u-vol-1';
      const statusRes = CertificateService.getVolunteerCertificateStatus(userId);

      const responsePayload: any = {
        success: true,
        state: statusRes.state,
        reason: statusRes.reason,
        progress: statusRes.progress,
        request: statusRes.request,
      };

      if (statusRes.state === 'approved') {
        responsePayload.certificate = statusRes.certificate;
      } else {
        // Eligibility info without issued certificate download data or number
        responsePayload.certificate = {
          isEligible: statusRes.state === 'eligible',
          state: statusRes.state,
          minimumHoursRequired: 10,
          sample: true,
          signatoryPlaceholder: '[Authorised signatory: to be added by TBI]',
          disclaimer: 'Sample certificate: not official until approved by TBI',
        };
      }

      return res.json(responsePayload);
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  public static async requestCertificate(req: Request, res: Response) {
    try {
      const userId = req.user?.id || 'u-vol-1';
      const request = CertificateService.createCertificateRequest(userId);
      return res.status(201).json({ success: true, request });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }

  public static async getAdminCertificates(req: Request, res: Response) {
    try {
      const adminUnitId = req.user?.unitId;
      const isTrustAdmin =
        (req.user?.roles as any)?.includes('trust_admin') ||
        (req.user?.role as any) === 'trust_admin';
      const requests = CertificateService.getAdminCertificates({
        status: req.query.status as string,
        unitId: req.query.unit as string,
        search: req.query.search as string,
        from: req.query.from as string,
        to: req.query.to as string,
        adminUnitId,
        isTrustAdmin,
      });
      return res.json({ success: true, requests });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  public static async getAdminCertificateById(req: Request, res: Response) {
    try {
      const id = req.params.id;
      const adminUnitId = req.user?.unitId;
      const isTrustAdmin =
        (req.user?.roles as any)?.includes('trust_admin') ||
        (req.user?.role as any) === 'trust_admin';
      const request = CertificateService.getAdminCertificateById(id, adminUnitId, isTrustAdmin);
      return res.json({ success: true, request });
    } catch (err: any) {
      const status = err.message.includes('Forbidden')
        ? 403
        : err.message.includes('not found')
        ? 404
        : 400;
      return res.status(status).json({ success: false, error: err.message });
    }
  }

  public static async decideCertificate(req: Request, res: Response) {
    try {
      const id = req.params.id;
      const adminId = req.user?.id || 'u-adm-1';
      const adminUnitId = req.user?.unitId;
      const isTrustAdmin =
        (req.user?.roles as any)?.includes('trust_admin') ||
        (req.user?.role as any) === 'trust_admin';
      const { decision, overrideNote, decisionReason } = req.body;

      if (decision !== 'approved' && decision !== 'rejected') {
        return res
          .status(400)
          .json({ success: false, error: 'Decision must be approved or rejected.' });
      }

      const request = CertificateService.decideCertificate(
        id,
        adminId,
        decision,
        { overrideNote, decisionReason },
        adminUnitId,
        isTrustAdmin
      );
      return res.json({ success: true, request });
    } catch (err: any) {
      const status = err.message.includes('Forbidden')
        ? 403
        : err.message.includes('not found')
        ? 404
        : 400;
      return res.status(status).json({ success: false, error: err.message });
    }
  }

  public static async revokeCertificate(req: Request, res: Response) {
    try {
      const id = req.params.id;
      const adminId = req.user?.id || 'u-adm-1';
      const adminUnitId = req.user?.unitId;
      const isTrustAdmin =
        (req.user?.roles as any)?.includes('trust_admin') ||
        (req.user?.role as any) === 'trust_admin';
      const { reason } = req.body;

      const request = CertificateService.revokeCertificate(
        id,
        adminId,
        reason,
        adminUnitId,
        isTrustAdmin
      );
      return res.json({ success: true, request });
    } catch (err: any) {
      const status = err.message.includes('Forbidden')
        ? 403
        : err.message.includes('not found')
        ? 404
        : 400;
      return res.status(status).json({ success: false, error: err.message });
    }
  }

  public static async verifyCertificate(req: Request, res: Response) {
    try {
      const number = req.params.number;
      const verification = CertificateService.verifyCertificate(number);
      return res.json({ success: true, verification });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  public static async addThankYouNote(req: Request, res: Response) {
    try {
      const visitId = req.params.id;
      const senderUserId = req.user?.id || req.body.senderUserId;
      const { text, presetKey } = req.body;

      if (!senderUserId) {
        return res.status(401).json({ success: false, error: 'Sender identification required.' });
      }

      const note = ThankYouNoteService.addThankYouNote({
        visitId,
        senderUserId,
        text,
        presetKey,
      });

      return res.status(201).json({ success: true, note });
    } catch (err: any) {
      const status = err.message.includes('Only the senior') ? 403 : 400;
      return res.status(status).json({ success: false, error: err.message });
    }
  }

  public static async getVolunteerThankYouNotes(req: Request, res: Response) {
    try {
      const userId = req.user?.id || 'u-vol-1';
      const notes = ThankYouNoteService.getVolunteerThankYouNotes(userId);
      return res.json({ success: true, notes });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  public static async hideThankYouNote(req: Request, res: Response) {
    try {
      const noteId = req.params.id;
      const userId = req.user?.id || 'u-vol-1';
      const hide = req.body.hide !== undefined ? req.body.hide : true;

      const note = ThankYouNoteService.hideThankYouNote(noteId, userId, hide);
      return res.json({ success: true, note });
    } catch (err: any) {
      const status = err.message.includes('Unauthorized') ? 403 : 400;
      return res.status(status).json({ success: false, error: err.message });
    }
  }

  public static async getAdminImpactReport(req: Request, res: Response) {
    try {
      const adminUnitId = req.user?.unitId;
      const isTrustAdmin =
        (req.user?.roles as any)?.includes('trust_admin') ||
        (req.user?.role as any) === 'trust_admin';
      const requestedUnitId = req.query.unit as string | undefined;

      // Unit admins cannot inspect another unit
      if (!isTrustAdmin && requestedUnitId && adminUnitId && requestedUnitId !== adminUnitId) {
        return res.status(403).json({
          success: false,
          error: 'Unit admins can only access impact data for their assigned unit.',
        });
      }

      const report = AdminImpactService.getAdminImpactReport({
        adminUnitId,
        requestedUnitId,
        isTrustAdmin,
        from: req.query.from as string,
        to: req.query.to as string,
      });

      return res.json({ success: true, report });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}

import { dataStore } from '../data/store';
import { ImpactService } from './impactService';
import {
  CertificateRequest,
  CertificateRequestStatus,
  CertificateAdminChecklist,
  VolunteerCertificate,
  VolunteerCertificateStatusResponse,
  VolunteerCertificateState,
} from '../models/types';

export const CERTIFICATE_CONFIG = {
  minHours: 10, // 10 hours = 600 minutes
  minMinutes: 600,
  verificationRequired: true,
  thresholdNotice: 'TBI to confirm',
};

export const CERTIFICATE_MINIMUM_HOURS = CERTIFICATE_CONFIG.minHours;

export class CertificateService {
  /**
   * Helper for backwards compatibility and test assertions.
   */
  public static getCertificateData(userId: string): VolunteerCertificate {
    const statusRes = this.getVolunteerCertificateStatus(userId);
    if (statusRes.certificate) {
      return statusRes.certificate;
    }
    const user = dataStore.getUserById(userId);
    const stats = ImpactService.getUserImpactStats(userId);
    const unit = user?.unitId ? dataStore.getUnitById(user.unitId) : null;
    const isEligible = stats.totalHours >= CERTIFICATE_CONFIG.minHours;

    let period = 'Recent service';
    if (stats.firstVisitDate && stats.lastVisitDate) {
      const d1 = new Date(stats.firstVisitDate);
      const d2 = new Date(stats.lastVisitDate);
      const m1 = d1.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      const m2 = d2.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      period = m1 === m2 ? m1 : `${m1} – ${m2}`;
    }

    return {
      volunteerId: userId,
      volunteerName: user?.name || 'Volunteer',
      hours: stats.totalHours,
      totalMinutes: stats.totalMinutes,
      period,
      unit: unit ? unit.name : 'Jaipur Central Unit',
      issueDate: new Date().toLocaleDateString('en-GB'),
      certificateNumber: 'TBI-CERT-PREVIEW',
      isEligible,
      minimumHoursRequired: CERTIFICATE_CONFIG.minHours,
      thresholdNotice: 'TBI to confirm',
      isSample: true,
      sample: true,
      signatoryPlaceholder: '[Authorised signatory: to be added by TBI]',
      disclaimer: 'Sample certificate: not official until approved by TBI',
    };
  }
  /**
   * Helper: formats display name as First name and last initial only (e.g. "Nisha P.")
   * Ensures senior privacy and volunteer surname minimization.
   */
  public static formatDisplayName(name?: string): string {
    if (!name) return 'Volunteer';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0];
    const first = parts[0];
    const lastInitial = parts[parts.length - 1][0].toUpperCase();
    return `${first} ${lastInitial}.`;
  }

  /**
   * Evaluates the checklist criteria from ledger and verification records.
   */
  public static computeAdminChecklist(
    volunteerId: string,
    hoursAtRequestMinutes: number
  ): CertificateAdminChecklist {
    // 1. hoursMatchLedger: ledger earned hours in minutes >= hoursAtRequest
    const creditEntries = dataStore.getCreditEntries(volunteerId);
    const earnedMinutes = creditEntries
      .filter((c) => c.type === 'earned' && c.hours > 0)
      .reduce((sum, c) => sum + c.hours * 60, 0);
    const hoursMatchLedger =
      earnedMinutes >= hoursAtRequestMinutes && earnedMinutes >= CERTIFICATE_CONFIG.minMinutes;

    // 2. identityVerified: verification status === 'verified'
    const ver = dataStore.getVerificationByUserId(volunteerId);
    const identityVerified = ver?.status === 'verified';

    // 3. noOpenConcern: mock check for safety complaints / open incident reports
    const noOpenConcern = true;

    // 4. notSuspended: account active
    const user = dataStore.getUserById(volunteerId);
    const notSuspended = user?.status !== 'suspended';

    return {
      hoursMatchLedger,
      identityVerified,
      noOpenConcern,
      notSuspended,
    };
  }

  /**
   * Generates a sequential certificate number for the current year.
   * E.g. TBI-CERT-2026-0002
   */
  public static generateCertificateNumber(): string {
    const year = new Date().getFullYear();
    const prefix = `TBI-CERT-${year}-`;
    const all = dataStore.getCertificateRequests();
    let maxSeq = 0;

    for (const r of all) {
      if (r.certificateNumber && r.certificateNumber.startsWith(prefix)) {
        const numPart = r.certificateNumber.replace(prefix, '');
        const parsed = parseInt(numPart, 10);
        if (!isNaN(parsed) && parsed > maxSeq) {
          maxSeq = parsed;
        }
      }
    }

    const nextSeq = maxSeq + 1;
    return `${prefix}${String(nextSeq).padStart(4, '0')}`;
  }

  /**
   * GET /me/certificate
   * Returns current state machine state:
   * 'not_eligible' | 'eligible' | 'requested' | 'approved' | 'rejected' | 'revoked'
   * Note: No certificate download payload is returned before admin approval.
   */
  public static getVolunteerCertificateStatus(
    userId: string
  ): VolunteerCertificateStatusResponse {
    const user = dataStore.getUserById(userId);
    const stats = ImpactService.getUserImpactStats(userId);
    const ver = dataStore.getVerificationByUserId(userId);
    const isVerified = ver?.status === 'verified';
    const hasRequiredHours = stats.totalMinutes >= CERTIFICATE_CONFIG.minMinutes;

    const userRequests = dataStore.getCertificateRequestsByVolunteer(userId);

    // 1. Check for approved certificate first
    const approvedReq = userRequests.find((r) => r.status === 'approved');
    if (approvedReq) {
      const unit = dataStore.getUnitById(approvedReq.unitId);
      const snapshotMinutes = approvedReq.issuedMinutesSnapshot || approvedReq.hoursAtRequest;
      const snapshotHours = Math.round(snapshotMinutes / 60);

      let period = 'Service period';
      if (approvedReq.periodFrom && approvedReq.periodTo) {
        const d1 = new Date(approvedReq.periodFrom);
        const d2 = new Date(approvedReq.periodTo);
        const m1 = d1.toLocaleString('en-US', { month: 'short', year: 'numeric' });
        const m2 = d2.toLocaleString('en-US', { month: 'short', year: 'numeric' });
        period = m1 === m2 ? m1 : `${m1} – ${m2}`;
      }

      const issueDateStr = approvedReq.decidedAt
        ? new Date(approvedReq.decidedAt).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        : new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          });

      const cert: VolunteerCertificate = {
        volunteerId: userId,
        volunteerName: user?.name || 'Volunteer',
        hours: snapshotHours,
        totalMinutes: snapshotMinutes,
        issuedMinutesSnapshot: snapshotMinutes,
        period,
        unit: unit ? unit.name : 'Jaipur Central Unit',
        issueDate: issueDateStr,
        certificateNumber: approvedReq.certificateNumber || 'TBI-CERT-2026-0001',
        isEligible: true,
        minimumHoursRequired: CERTIFICATE_CONFIG.minHours,
        thresholdNotice: CERTIFICATE_CONFIG.thresholdNotice,
        isSample: true,
        sample: true,
        signatoryPlaceholder: '[Authorised signatory: to be added by TBI]',
        disclaimer: 'Sample certificate: not official until approved by TBI',
        requestId: approvedReq.id,
        status: 'approved',
      };

      return {
        state: 'approved',
        request: approvedReq,
        certificate: cert,
      };
    }

    // 2. Check for currently pending request
    const pendingReq = userRequests.find((r) => r.status === 'requested');
    if (pendingReq) {
      return {
        state: 'requested',
        request: pendingReq,
        reason: 'Your certificate request is currently under review by your unit admin.',
      };
    }

    // 3. Check latest non-approved request (rejected or revoked)
    if (userRequests.length > 0) {
      const sorted = [...userRequests].sort(
        (a, b) => new Date(b.updatedAt || b.requestedAt).getTime() - new Date(a.updatedAt || a.requestedAt).getTime()
      );
      const latest = sorted[0];

      if (latest.status === 'revoked') {
        return {
          state: 'revoked',
          request: latest,
          reason: latest.decisionReason || 'Certificate was revoked by unit administration.',
        };
      }

      if (latest.status === 'rejected') {
        // Can request again if eligible now
        return {
          state: 'rejected',
          request: latest,
          reason: latest.decisionReason || 'Certificate request was not approved.',
          progress: {
            currentMinutes: stats.totalMinutes,
            requiredMinutes: CERTIFICATE_CONFIG.minMinutes,
            isVerified,
          },
        };
      }
    }

    // 4. No open/historical block: evaluate baseline eligibility
    if (hasRequiredHours && isVerified) {
      return {
        state: 'eligible',
        progress: {
          currentMinutes: stats.totalMinutes,
          requiredMinutes: CERTIFICATE_CONFIG.minMinutes,
          isVerified: true,
        },
      };
    }

    // 5. Not eligible yet
    let reason = '';
    if (!hasRequiredHours) {
      const neededHours = Math.ceil((CERTIFICATE_CONFIG.minMinutes - stats.totalMinutes) / 60);
      reason = `Requires at least ${CERTIFICATE_CONFIG.minHours} hours of completed service (${neededHours}h to go).`;
    } else if (!isVerified) {
      reason = 'Identity verification is required before requesting a certificate of service.';
    }

    return {
      state: 'not_eligible',
      reason,
      progress: {
        currentMinutes: stats.totalMinutes,
        requiredMinutes: CERTIFICATE_CONFIG.minMinutes,
        isVerified,
      },
    };
  }

  /**
   * POST /me/certificate/request
   * Volunteer submits a certificate request.
   */
  public static createCertificateRequest(userId: string): CertificateRequest {
    const user = dataStore.getUserById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const currentStatus = this.getVolunteerCertificateStatus(userId);
    if (currentStatus.state === 'requested') {
      throw new Error('You already have an open certificate request under review.');
    }
    if (currentStatus.state === 'approved') {
      throw new Error('You already have an active approved certificate.');
    }
    if (currentStatus.state === 'not_eligible') {
      throw new Error(currentStatus.reason || 'You are not eligible to request a certificate.');
    }

    const stats = ImpactService.getUserImpactStats(userId);
    const ver = dataStore.getVerificationByUserId(userId);
    const unitId = user.unitId || 'unit-jaipur-1';

    const now = new Date().toISOString();
    const periodFrom = stats.firstVisitDate || now;
    const periodTo = stats.lastVisitDate || now;
    const hoursAtRequest = stats.totalMinutes;
    const visitsAtRequest = stats.visitCount;

    const adminChecklist = this.computeAdminChecklist(userId, hoursAtRequest);

    const newRequest: CertificateRequest = {
      id: `cr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      volunteerId: userId,
      volunteerName: user.name,
      unitId,
      status: 'requested',
      requestedAt: now,
      hoursAtRequest,
      visitsAtRequest,
      periodFrom,
      periodTo,
      verificationStatusAtRequest: ver?.status || 'unverified',
      adminChecklist,
      history: [
        {
          id: `h-${Date.now()}-1`,
          action: 'requested',
          toStatus: 'requested',
          performedBy: userId,
          timestamp: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    dataStore.addCertificateRequest(newRequest);

    // Notify volunteer of receipt
    dataStore.addNotification({
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId,
      title: 'Certificate Requested',
      body: 'Your certificate request has been submitted to your unit admin for review.',
      read: false,
      createdAt: now,
    });

    return newRequest;
  }

  /**
   * GET /admin/certificates
   * Unit-scoped listing with filters.
   */
  public static getAdminCertificates(options: {
    status?: string;
    unitId?: string;
    search?: string;
    from?: string;
    to?: string;
    adminUnitId?: string;
    isTrustAdmin?: boolean;
  }): CertificateRequest[] {
    const { status, unitId, search, adminUnitId, isTrustAdmin } = options;

    const effectiveUnitId = isTrustAdmin ? unitId : adminUnitId;
    return dataStore.getCertificateRequests({
      status,
      unitId: effectiveUnitId,
      search,
    });
  }

  /**
   * GET /admin/certificates/:id
   * Detail view with recomputed checklist.
   */
  public static getAdminCertificateById(
    id: string,
    adminUnitId?: string,
    isTrustAdmin?: boolean
  ): CertificateRequest {
    const req = dataStore.getCertificateRequestById(id);
    if (!req) {
      throw new Error('Certificate request not found');
    }

    if (!isTrustAdmin && adminUnitId && req.unitId !== adminUnitId) {
      throw new Error('Forbidden: Unit admin can only access requests for their assigned unit.');
    }

    // Recompute current checklist live
    const liveChecklist = this.computeAdminChecklist(req.volunteerId, req.hoursAtRequest);
    return {
      ...req,
      adminChecklist: liveChecklist,
    };
  }

  /**
   * POST /admin/certificates/:id/decision
   * Approve or reject a request.
   */
  public static decideCertificate(
    id: string,
    adminId: string,
    decision: 'approved' | 'rejected',
    payload: { overrideNote?: string; decisionReason?: string },
    adminUnitId?: string,
    isTrustAdmin?: boolean
  ): CertificateRequest {
    const req = dataStore.getCertificateRequestById(id);
    if (!req) {
      throw new Error('Certificate request not found');
    }

    if (!isTrustAdmin && adminUnitId && req.unitId !== adminUnitId) {
      throw new Error('Forbidden: Unit admin can only manage requests in their assigned unit.');
    }

    if (req.status !== 'requested') {
      throw new Error(`Cannot decide on request that is already ${req.status}`);
    }

    const now = new Date().toISOString();

    if (decision === 'rejected') {
      if (!payload.decisionReason || !payload.decisionReason.trim()) {
        throw new Error('Rejection reason is required.');
      }

      const updated = dataStore.updateCertificateRequest(id, {
        status: 'rejected',
        decidedBy: adminId,
        decidedAt: now,
        decisionReason: payload.decisionReason.trim(),
        history: [
          ...req.history,
          {
            id: `h-${Date.now()}`,
            action: 'rejected',
            fromStatus: 'requested',
            toStatus: 'rejected',
            performedBy: adminId,
            timestamp: now,
            reason: payload.decisionReason.trim(),
          },
        ],
      });

      // Notify volunteer
      dataStore.addNotification({
        id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        userId: req.volunteerId,
        title: 'Certificate Request Update',
        body: `Your certificate request was not approved: ${payload.decisionReason.trim()}`,
        read: false,
        createdAt: now,
      });

      return updated!;
    }

    // Decision: approved
    const liveChecklist = this.computeAdminChecklist(req.volunteerId, req.hoursAtRequest);
    const hasFailedCheck =
      !liveChecklist.hoursMatchLedger ||
      !liveChecklist.identityVerified ||
      !liveChecklist.noOpenConcern ||
      !liveChecklist.notSuspended;

    if (hasFailedCheck && (!payload.overrideNote || !payload.overrideNote.trim())) {
      throw new Error(
        'Approving with a failed checklist item requires an override note explaining the reason.'
      );
    }

    const certNum = this.generateCertificateNumber();
    const snapshotMinutes = req.hoursAtRequest;

    const updated = dataStore.updateCertificateRequest(id, {
      status: 'approved',
      decidedBy: adminId,
      decidedAt: now,
      certificateNumber: certNum,
      issuedMinutesSnapshot: snapshotMinutes,
      overrideNote: payload.overrideNote ? payload.overrideNote.trim() : undefined,
      adminChecklist: liveChecklist,
      history: [
        ...req.history,
        {
          id: `h-${Date.now()}`,
          action: 'approved',
          fromStatus: 'requested',
          toStatus: 'approved',
          performedBy: adminId,
          timestamp: now,
          note: payload.overrideNote ? payload.overrideNote.trim() : undefined,
        },
      ],
    });

    // Notify volunteer
    dataStore.addNotification({
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: req.volunteerId,
      title: 'Certificate Approved!',
      body: `Your Certificate of Service (${certNum}) has been approved and is ready to download.`,
      read: false,
      createdAt: now,
    });

    return updated!;
  }

  /**
   * POST /admin/certificates/:id/revoke
   * Revoke an issued certificate.
   */
  public static revokeCertificate(
    id: string,
    adminId: string,
    reason: string,
    adminUnitId?: string,
    isTrustAdmin?: boolean
  ): CertificateRequest {
    if (!reason || !reason.trim()) {
      throw new Error('Revocation reason is required.');
    }

    const req = dataStore.getCertificateRequestById(id);
    if (!req) {
      throw new Error('Certificate request not found');
    }

    if (!isTrustAdmin && adminUnitId && req.unitId !== adminUnitId) {
      throw new Error('Forbidden: Unit admin can only revoke certificates in their assigned unit.');
    }

    if (req.status !== 'approved') {
      throw new Error('Only approved certificates can be revoked.');
    }

    const now = new Date().toISOString();
    const updated = dataStore.updateCertificateRequest(id, {
      status: 'revoked',
      decisionReason: reason.trim(),
      history: [
        ...req.history,
        {
          id: `h-${Date.now()}`,
          action: 'revoked',
          fromStatus: 'approved',
          toStatus: 'revoked',
          performedBy: adminId,
          timestamp: now,
          reason: reason.trim(),
        },
      ],
    });

    // Notify volunteer
    dataStore.addNotification({
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: req.volunteerId,
      title: 'Certificate Revoked',
      body: `Your Certificate of Service (${req.certificateNumber}) was revoked: ${reason.trim()}`,
      read: false,
      createdAt: now,
    });

    return updated!;
  }

  /**
   * GET /admin/certificates/verify/:number
   * Public or admin verification of certificate validity.
   * Returns display name as "First L." (first name and last initial only).
   */
  public static verifyCertificate(certificateNumber: string): {
    status: 'valid' | 'revoked' | 'not_found';
    certificateNumber?: string;
    volunteerDisplayName?: string;
    hours?: number;
    issueDate?: string;
    unit?: string;
    revokedAt?: string;
    reason?: string;
    sample?: boolean;
    disclaimer?: string;
    message?: string;
  } {
    const req = dataStore.getCertificateByNumber(certificateNumber);
    if (!req) {
      return {
        status: 'not_found',
        message: 'Certificate number not found in registry.',
      };
    }

    const user = dataStore.getUserById(req.volunteerId);
    const unit = dataStore.getUnitById(req.unitId);
    const displayName = this.formatDisplayName(user?.name);
    const hours = Math.round((req.issuedMinutesSnapshot || req.hoursAtRequest) / 60);

    const issueDateStr = req.decidedAt
      ? new Date(req.decidedAt).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : 'Recent';

    if (req.status === 'revoked') {
      return {
        status: 'revoked',
        certificateNumber: req.certificateNumber,
        volunteerDisplayName: displayName,
        hours,
        issueDate: issueDateStr,
        unit: unit?.name || 'Jaipur Unit',
        revokedAt: req.updatedAt,
        reason: req.decisionReason,
        sample: true,
        disclaimer: 'Sample certificate: not official until approved by TBI',
        message: 'This certificate has been revoked and is no longer valid.',
      };
    }

    if (req.status === 'approved') {
      return {
        status: 'valid',
        certificateNumber: req.certificateNumber,
        volunteerDisplayName: displayName,
        hours,
        issueDate: issueDateStr,
        unit: unit?.name || 'Jaipur Unit',
        sample: true,
        disclaimer: 'Sample certificate: not official until approved by TBI',
      };
    }

    return {
      status: 'not_found',
      message: 'Certificate has not been approved or issued.',
    };
  }
}

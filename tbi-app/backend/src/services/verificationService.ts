import fs from 'fs';
import path from 'path';
import { dataStore } from '../data/store';
import { config } from '../config';
import {
  VerificationRecord,
  VerificationStatus,
  VerificationMethod,
  IdType,
  VerificationDocument,
  DocumentAccessLog,
  User,
} from '../models/types';
import { AuthenticatedUser } from '../middleware/auth';

const VALID_TRANSITIONS: Record<VerificationStatus, VerificationStatus[]> = {
  not_started: ['in_review', 'verified'],
  in_review: ['verified', 'needs_resubmission', 'rejected'],
  needs_resubmission: ['in_review', 'verified'],
  rejected: ['in_review'],
  verified: [],
};

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export class VerificationService {
  /**
   * Validates state machine transition.
   */
  public static validateTransition(from: VerificationStatus, to: VerificationStatus): void {
    if (from === to) return;
    const allowed = VALID_TRANSITIONS[from] || [];
    if (!allowed.includes(to)) {
      const err: any = new Error(`Cannot transition verification status from '${from}' to '${to}'.`);
      err.statusCode = 400;
      throw err;
    }
  }

  /**
   * Start DigiLocker simulation (Mock consent payload)
   * Simulated only - no real UIDAI / DigiLocker network calls.
   */
  public static startDigiLocker(userId: string): {
    simulated: boolean;
    disclaimer: string;
    consentPayload: {
      sharedFields: {
        name: string;
        dob: string;
        idType: string;
        maskedId: string;
      };
      purpose: string;
      validity: string;
      consentGrantedAt: string;
    };
  } {
    const user = dataStore.getUserById(userId);
    const userName = user?.name || 'Applicant';

    return {
      simulated: true,
      disclaimer: 'Simulated DigiLocker environment for demo only. No actual DigiLocker or UIDAI connection.',
      consentPayload: {
        sharedFields: {
          name: userName,
          dob: '01/01/1958',
          idType: 'aadhaar',
          maskedId: 'XXXX-XXXX-1234',
        },
        purpose: 'Identity verification for Time Bank of India community membership',
        validity: 'Single-use authorization valid for 15 minutes',
        consentGrantedAt: new Date().toISOString(),
      },
    };
  }

  /**
   * Complete DigiLocker simulation
   */
  public static completeDigiLocker(
    userId: string,
    params?: { idType?: IdType; idLast4?: string }
  ): {
    simulated: boolean;
    disclaimer: string;
    data: VerificationRecord;
  } {
    const user = dataStore.getUserById(userId);
    if (!user) {
      const err: any = new Error(`User ${userId} not found.`);
      err.statusCode = 404;
      throw err;
    }

    const existing = dataStore.getVerificationByUserId(userId);
    const currentStatus = existing ? existing.status : 'not_started';
    const targetStatus: VerificationStatus = config.digilockerAutoVerify ? 'verified' : 'in_review';

    this.validateTransition(currentStatus, targetStatus);

    const now = new Date().toISOString();
    const idType = params?.idType || 'aadhaar';
    const idLast4 = (params?.idLast4 && /^\d{4}$/.test(params.idLast4)) ? params.idLast4 : '1234';

    const historyItem = {
      id: `hist-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      action: config.digilockerAutoVerify ? 'digilocker_verified' : 'digilocker_submitted',
      fromStatus: currentStatus,
      toStatus: targetStatus,
      performedBy: userId,
      timestamp: now,
      note: config.digilockerAutoVerify
        ? 'Verified automatically via simulated DigiLocker'
        : 'Submitted via simulated DigiLocker (awaiting admin review)',
    };

    let record: VerificationRecord;

    if (existing) {
      record = {
        ...existing,
        status: targetStatus,
        method: 'digilocker_demo',
        idType,
        idLast4,
        submittedAt: now,
        decidedAt: targetStatus === 'verified' ? now : undefined,
        decidedBy: targetStatus === 'verified' ? 'system-digilocker-demo' : undefined,
        decisionReason: targetStatus === 'verified' ? 'Verified via simulated DigiLocker' : undefined,
        history: [...(existing.history || []), historyItem],
      };
      dataStore.updateVerification(existing.id, record);
    } else {
      record = {
        id: `ver-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        userId,
        status: targetStatus,
        method: 'digilocker_demo',
        idType,
        idLast4,
        documents: [],
        submittedAt: now,
        decidedAt: targetStatus === 'verified' ? now : undefined,
        decidedBy: targetStatus === 'verified' ? 'system-digilocker-demo' : undefined,
        decisionReason: targetStatus === 'verified' ? 'Verified via simulated DigiLocker' : undefined,
        history: [historyItem],
      };
      dataStore.createVerification(record);
    }

    // Sync with User entity for DigiLocker Completion
    dataStore.updateUser(userId, {
      verificationStatus: targetStatus,
      isVerified: targetStatus === 'verified',
    });

    // Add user notification
    dataStore.addNotification({
      id: `notif-${Date.now()}`,
      userId,
      title: targetStatus === 'verified' ? 'Verification Approved' : 'Verification Submitted',
      body: targetStatus === 'verified'
        ? 'Your identity has been verified via simulated DigiLocker.'
        : 'Your identity documents have been submitted for review.',
      read: false,
      type: targetStatus === 'verified' ? 'verification_approved' : 'verification_submitted',
      createdAt: now,
    });

    return {
      simulated: true,
      disclaimer: 'Simulated DigiLocker environment for demo only. No actual DigiLocker or UIDAI connection.',
      data: record,
    };
  }

  /**
   * Submit manual document verification
   */
  public static submitManualVerification(
    userId: string,
    payload: {
      method?: VerificationMethod;
      idType?: IdType;
      idLast4?: string;
      assistedType?: 'phone_call' | 'in_person';
      assistedPreferredTime?: string;
      assistedNote?: string;
      documents?: Array<{
        side: 'front' | 'back';
        fileName: string;
        mimeType: string;
        sizeBytes: number;
        fileData?: string; // base64 or sample data
      }>;
    }
  ): VerificationRecord {
    const user = dataStore.getUserById(userId);
    if (!user) {
      const err: any = new Error(`User ${userId} not found.`);
      err.statusCode = 404;
      throw err;
    }

    const now = new Date().toISOString();
    const isAssisted = payload.method === 'assisted_by_admin';

    if (isAssisted) {
      const existing = dataStore.getVerificationByUserId(userId);
      const currentStatus = existing ? existing.status : 'not_started';
      this.validateTransition(currentStatus, 'in_review');

      const assistedNote = payload.assistedNote || (payload.assistedType ? `${payload.assistedType} requested at ${payload.assistedPreferredTime || 'flexible time'}` : 'Assisted verification requested');
      const historyItem = {
        id: `hist-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        action: 'assisted_requested',
        fromStatus: currentStatus,
        toStatus: 'in_review' as VerificationStatus,
        performedBy: userId,
        timestamp: now,
        note: assistedNote,
      };

      let record: VerificationRecord;
      if (existing) {
        record = {
          ...existing,
          status: 'in_review',
          method: 'assisted_by_admin',
          idType: payload.idType || 'other_govt_id',
          idLast4: payload.idLast4 || '0000',
          documents: [],
          assistedNote,
          submittedAt: now,
          history: [...(existing.history || []), historyItem],
        };
        dataStore.updateVerification(existing.id, record);
      } else {
        record = {
          id: `ver-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          userId,
          status: 'in_review',
          method: 'assisted_by_admin',
          idType: payload.idType || 'other_govt_id',
          idLast4: payload.idLast4 || '0000',
          documents: [],
          assistedNote,
          submittedAt: now,
          history: [historyItem],
        };
        dataStore.createVerification(record);
      }

      dataStore.updateUser(userId, {
        verificationStatus: 'in_review',
        isVerified: false,
      });

      dataStore.addNotification({
        id: `notif-${Date.now()}`,
        userId,
        title: 'Assisted Verification Requested',
        body: 'Your assisted verification request has been received. Your unit coordinator will contact you.',
        read: false,
        type: 'verification_submitted',
        createdAt: now,
      });

      return record;
    }

    if (!payload.idType || !['aadhaar', 'voter_id', 'driving_licence', 'other_govt_id'].includes(payload.idType)) {
      const err: any = new Error('Valid idType is required (aadhaar, voter_id, driving_licence, other_govt_id).');
      err.statusCode = 400;
      throw err;
    }

    if (!payload.idLast4 || !/^\d{4}$/.test(payload.idLast4)) {
      const err: any = new Error('idLast4 must be exactly 4 numeric digits.');
      err.statusCode = 400;
      throw err;
    }

    if (!Array.isArray(payload.documents) || payload.documents.length === 0 || payload.documents.length > 2) {
      const err: any = new Error('Uploads must contain at least 1 and at most 2 documents (front and optional back).');
      err.statusCode = 400;
      throw err;
    }

    // Check duplicate sides
    const sides = payload.documents.map((d) => d.side);
    if (new Set(sides).size !== sides.length) {
      const err: any = new Error('Uploads cannot contain duplicate document sides.');
      err.statusCode = 400;
      throw err;
    }

    // Validate each document
    const storedDocs: VerificationDocument[] = [];

    for (const doc of payload.documents) {
      if (!['front', 'back'].includes(doc.side)) {
        const err: any = new Error(`Invalid document side '${doc.side}'. Must be 'front' or 'back'.`);
        err.statusCode = 400;
        throw err;
      }

      if (!ALLOWED_MIME_TYPES.includes(doc.mimeType)) {
        const err: any = new Error(`Unsupported file type '${doc.mimeType}'. Allowed: JPG, PNG, PDF.`);
        err.statusCode = 400;
        err.code = 'INVALID_FILE_TYPE';
        throw err;
      }

      if (doc.sizeBytes > MAX_FILE_SIZE_BYTES) {
        const err: any = new Error(`File '${doc.fileName}' exceeds maximum allowed size of 5 MB.`);
        err.statusCode = 400;
        throw err;
      }

      const docId = `doc-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const storedRef = `uploads/temp_${docId}_${doc.fileName}`;

      if (doc.fileData) {
        dataStore.storeUploadedFile(storedRef, {
          base64: doc.fileData,
          mimeType: doc.mimeType,
        });
      }

      storedDocs.push({
        id: docId,
        side: doc.side,
        fileName: doc.fileName,
        mimeType: doc.mimeType,
        sizeBytes: doc.sizeBytes,
        storedRef,
        fileData: doc.fileData,
      });
    }

    const existing = dataStore.getVerificationByUserId(userId);
    const currentStatus = existing ? existing.status : 'not_started';

    this.validateTransition(currentStatus, 'in_review');

    const historyItem = {
      id: `hist-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      action: 'submitted',
      fromStatus: currentStatus,
      toStatus: 'in_review' as VerificationStatus,
      performedBy: userId,
      timestamp: now,
      note: 'Manual upload submitted by applicant',
    };

    let record: VerificationRecord;

    if (existing) {
      record = {
        ...existing,
        status: 'in_review',
        method: 'manual_upload',
        idType: payload.idType,
        idLast4: payload.idLast4,
        documents: storedDocs,
        submittedAt: now,
        decidedAt: undefined,
        decidedBy: undefined,
        decisionReason: undefined,
        history: [...(existing.history || []), historyItem],
      };
      dataStore.updateVerification(existing.id, record);
    } else {
      record = {
        id: `ver-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        userId,
        status: 'in_review',
        method: 'manual_upload',
        idType: payload.idType,
        idLast4: payload.idLast4,
        documents: storedDocs,
        submittedAt: now,
        history: [historyItem],
      };
      dataStore.createVerification(record);
    }

    // Sync with User entity for Manual Upload
    dataStore.updateUser(userId, {
      verificationStatus: 'in_review',
      isVerified: false,
    });

    // Add user notification
    dataStore.addNotification({
      id: `notif-${Date.now()}`,
      userId,
      title: 'Verification Submitted',
      body: 'Your identity documents have been submitted and are under review by your local unit administrator.',
      read: false,
      type: 'verification_submitted',
      createdAt: now,
    });

    return record;
  }

  /**
   * Get verification status for a specific user
   */
  public static getUserVerification(userId: string): VerificationRecord {
    const record = dataStore.getVerificationByUserId(userId);
    if (!record) {
      return {
        id: `ver-notstarted-${userId}`,
        userId,
        status: 'not_started',
        method: 'manual_upload',
        idType: 'aadhaar',
        idLast4: '0000',
        documents: [],
        submittedAt: new Date().toISOString(),
        history: [],
      };
    }
    return record;
  }

  /**
   * Admin: List verification queue with waiting time and unit scoping
   */
  public static getAdminQueue(
    adminUser: AuthenticatedUser,
    filters?: { status?: string; unitId?: string }
  ): Array<VerificationRecord & { user: Partial<User>; waitingTimeMs: number; waitingTimeDisplay: string }> {
    const isUnitAdmin = adminUser.role === 'unit_admin';
    const effectiveUnitId = isUnitAdmin ? adminUser.unitId : filters?.unitId;

    const records = dataStore.getVerifications({
      status: filters?.status,
      unitId: effectiveUnitId,
    });

    const now = Date.now();

    return records.map((rec) => {
      const user = dataStore.getUserById(rec.userId);
      const submittedMs = new Date(rec.submittedAt).getTime();
      const waitingTimeMs = Math.max(0, now - submittedMs);

      const hours = Math.floor(waitingTimeMs / (1000 * 60 * 60));
      const days = Math.floor(hours / 24);
      let waitingTimeDisplay = `${hours} hours waiting`;
      if (days > 0) {
        waitingTimeDisplay = `${days} day${days > 1 ? 's' : ''} waiting`;
      } else if (hours === 0) {
        const mins = Math.floor(waitingTimeMs / (1000 * 60));
        waitingTimeDisplay = `${mins} min${mins === 1 ? '' : 's'} waiting`;
      }

      return {
        ...rec,
        user: user
          ? {
              id: user.id,
              name: user.name,
              phone: user.phone,
              role: user.role,
              roles: user.roles,
              activeRole: user.activeRole,
              unitId: user.unitId,
              pincode: user.pincode,
              locality: user.locality,
            }
          : { id: rec.userId, name: 'Unknown User' },
        waitingTimeMs,
        waitingTimeDisplay,
        waitingHours: hours,
      };
    });
  }

  /**
   * Admin: Get verification record by ID with unit scoping
   */
  public static getAdminRecordById(adminUser: AuthenticatedUser, id: string): VerificationRecord & { user?: Partial<User> } {
    const record = dataStore.getVerificationById(id);
    if (!record) {
      const err: any = new Error(`Verification record ${id} not found.`);
      err.statusCode = 404;
      throw err;
    }

    const user = dataStore.getUserById(record.userId);

    // Unit scoping check
    if (adminUser.role === 'unit_admin' && user?.unitId !== adminUser.unitId) {
      const err: any = new Error('Access denied. Unit admins can only access verification records for their own unit.');
      err.statusCode = 403;
      throw err;
    }

    return {
      ...record,
      user: user
        ? {
            id: user.id,
            name: user.name,
            phone: user.phone,
            role: user.role,
            roles: user.roles,
            activeRole: user.activeRole,
            unitId: user.unitId,
            pincode: user.pincode,
            locality: user.locality,
          }
        : undefined,
    };
  }

  /**
   * Admin: Reveal sensitive document
   * Reason is required. Writes to DocumentAccessLog. Unit scoped.
   */
  public static revealDocument(
    adminUser: AuthenticatedUser,
    verificationId: string,
    docId: string,
    reason: string
  ): {
    accessLog: DocumentAccessLog;
    document: VerificationDocument;
    content?: string;
  } {
    if (!reason || typeof reason !== 'string' || reason.trim().length === 0) {
      const err: any = new Error('Audit reason is required to reveal document.');
      err.statusCode = 400;
      throw err;
    }

    const record = dataStore.getVerificationById(verificationId);
    if (!record) {
      const err: any = new Error(`Verification record ${verificationId} not found.`);
      err.statusCode = 404;
      throw err;
    }

    const user = dataStore.getUserById(record.userId);
    if (adminUser.role === 'unit_admin' && user?.unitId !== adminUser.unitId) {
      const err: any = new Error('Access denied. Unit admins can only access documents from their own unit.');
      err.statusCode = 403;
      throw err;
    }

    const doc = record.documents.find((d) => d.id === docId);
    if (!doc) {
      const err: any = new Error(`Document ${docId} not found in verification record ${verificationId}.`);
      err.statusCode = 404;
      throw err;
    }

    // Log the reveal action
    const accessLog: DocumentAccessLog = {
      id: `acc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      verificationId,
      docId,
      adminId: adminUser.id,
      reason: reason.trim(),
      viewedAt: new Date().toISOString(),
    };
    dataStore.addDocumentAccessLog(accessLog);

    // Retrieve file content if sample exists on disk or in temp storage
    let content = doc.fileData;
    if (!content && doc.storedRef.startsWith('sample_documents/')) {
      try {
        const filePath = path.join(__dirname, '../data', doc.storedRef);
        if (fs.existsSync(filePath)) {
          content = fs.readFileSync(filePath, 'utf-8');
        }
      } catch (e) {
        // Fallback for mock preview
        content = undefined;
      }
    } else if (!content) {
      const stored = dataStore.getUploadedFile(doc.storedRef);
      if (stored?.base64) {
        content = stored.base64;
      }
    }

    return {
      accessLog,
      document: doc,
      content,
    };
  }

  /**
   * Admin: Make decision on verification record
   * Unit scoped. Validates status transitions and required reasons.
   */
  public static makeDecision(
    adminUser: AuthenticatedUser,
    verificationId: string,
    payload: {
      decision: 'approve' | 'request_resubmission' | 'reject' | 'assisted';
      reason?: string;
      adminChecklist?: {
        nameMatches: boolean;
        photoClear: boolean;
        notExpired: boolean;
        detailsLegible: boolean;
      };
      assistedNote?: string;
    }
  ): VerificationRecord {
    const record = dataStore.getVerificationById(verificationId);
    if (!record) {
      const err: any = new Error(`Verification record ${verificationId} not found.`);
      err.statusCode = 404;
      throw err;
    }

    const user = dataStore.getUserById(record.userId);
    if (adminUser.role === 'unit_admin' && user?.unitId !== adminUser.unitId) {
      const err: any = new Error('Access denied. Unit admins can only decide verification records for their own unit.');
      err.statusCode = 403;
      throw err;
    }

    const now = new Date().toISOString();
    let toStatus: VerificationStatus;
    let action: string;
    let notificationTitle: string;
    let notificationBody: string;
    let notifType: string;

    switch (payload.decision) {
      case 'approve':
        toStatus = 'verified';
        action = 'approved';
        notificationTitle = 'Verification Approved';
        notificationBody = 'Your identity verification has been approved. You now have full access.';
        notifType = 'verification_approved';
        break;

      case 'request_resubmission':
        if (!payload.reason || payload.reason.trim().length === 0) {
          const err: any = new Error('Reason is required when requesting resubmission.');
          err.statusCode = 400;
          throw err;
        }
        toStatus = 'needs_resubmission';
        action = 'requested_resubmission';
        notificationTitle = 'Verification Needs Resubmission';
        notificationBody = `Please resubmit your documents: ${payload.reason}`;
        notifType = 'verification_needs_resubmission';
        break;

      case 'reject':
        if (!payload.reason || payload.reason.trim().length === 0) {
          const err: any = new Error('Reason is required when rejecting verification.');
          err.statusCode = 400;
          throw err;
        }
        toStatus = 'rejected';
        action = 'rejected';
        notificationTitle = 'Verification Rejected';
        notificationBody = `Your verification was rejected: ${payload.reason}`;
        notifType = 'verification_rejected';
        break;

      case 'assisted':
        toStatus = 'verified';
        action = 'assisted_verification';
        notificationTitle = 'Verification Approved (Assisted)';
        notificationBody = 'Your identity has been verified in-person by an administrator.';
        notifType = 'verification_approved';
        break;

      default: {
        const err: any = new Error(`Invalid decision '${(payload as any).decision}'. Must be approve, request_resubmission, reject, or assisted.`);
        err.statusCode = 400;
        throw err;
      }
    }

    this.validateTransition(record.status, toStatus);

    const historyItem = {
      id: `hist-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      action,
      fromStatus: record.status,
      toStatus,
      performedBy: adminUser.id,
      timestamp: now,
      reason: payload.reason,
      note: payload.assistedNote,
    };

    const updated: VerificationRecord = {
      ...record,
      status: toStatus,
      method: payload.decision === 'assisted' ? 'assisted_by_admin' : record.method,
      decidedAt: now,
      decidedBy: adminUser.id,
      decisionReason: payload.reason || (payload.decision === 'assisted' ? 'Assisted verification by admin' : 'Approved by unit admin'),
      adminChecklist: payload.adminChecklist || record.adminChecklist,
      assistedNote: payload.assistedNote || record.assistedNote,
      history: [...(record.history || []), historyItem],
    };

    dataStore.updateVerification(record.id, updated);
    dataStore.updateUser(record.userId, {
      verificationStatus: toStatus,
      isVerified: toStatus === 'verified',
    });

    // Notify user
    dataStore.addNotification({
      id: `notif-${Date.now()}`,
      userId: record.userId,
      title: notificationTitle,
      body: notificationBody,
      read: false,
      type: notifType,
      createdAt: now,
    });

    return updated;
  }

  /**
   * Admin: Get audit logs and status history
   */
  public static getLogs(adminUser: AuthenticatedUser, verificationId: string): {
    accessLogs: DocumentAccessLog[];
    history: any[];
  } {
    const record = dataStore.getVerificationById(verificationId);
    if (!record) {
      const err: any = new Error(`Verification record ${verificationId} not found.`);
      err.statusCode = 404;
      throw err;
    }

    const user = dataStore.getUserById(record.userId);
    if (adminUser.role === 'unit_admin' && user?.unitId !== adminUser.unitId) {
      const err: any = new Error('Access denied. Unit admins can only access logs for their own unit.');
      err.statusCode = 403;
      throw err;
    }

    const accessLogs = dataStore.getDocumentAccessLogs(verificationId);
    return {
      accessLogs,
      history: record.history || [],
    };
  }
}


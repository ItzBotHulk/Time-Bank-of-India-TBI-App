import type {
  AdminSummary,
  User,
  HelpRequest,
  VerificationQueueItem,
  VerificationRecord,
  VerificationDocument,
  DocumentAccessLog,
  VerificationHistoryItem,
  AdminChecklist,
  VerificationStatus,
  AdminImpactReport,
  CertificateRequest,
  CertificateRequestStatus,
  CertificateVerificationResult,
  LiveVisitAdminSummary,
  LiveMapAccessLog,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';

const FALLBACK_SUMMARY: AdminSummary = {
  unitId: 'unit-jaipur-1',
  unitName: 'Jaipur Unit',
  pendingApprovals: 12,
  openRequests: 8,
  visitsThisMonth: 64,
  hoursServed: 138,
  pendingVerifications: 2,
  pendingCertificates: 1,
  avgWaitDisplay: '41 hours',
  avgWaitHours: 41,
};

const FALLBACK_REQUESTS: HelpRequest[] = [
  {
    id: 'req-1',
    seniorId: 'u-sen-1',
    seniorName: 'Asha Devi',
    requestedBy: 'u-sen-1',
    service: 'Company visit',
    date: 'Saturday',
    time: '4:00 PM',
    location: 'Bapu Nagar, Jaipur',
    status: 'matched',
    volunteerId: 'u-vol-1',
    volunteerName: 'Riya S.',
    createdAt: '2026-10-25T10:00:00.000Z',
  },
  {
    id: 'req-2',
    seniorId: 'u-sen-2',
    seniorName: 'R. Kumar',
    requestedBy: 'u-sen-2',
    service: 'Hospital visit',
    date: 'Tomorrow',
    time: '10:00 AM',
    location: 'SMS Hospital, Jaipur',
    status: 'pending',
    volunteerName: 'Not assigned',
    createdAt: '2026-10-26T08:30:00.000Z',
  },
  {
    id: 'req-3',
    seniorId: 'u-sen-3',
    seniorName: 'M. Sharma',
    requestedBy: 'u-sen-3',
    service: 'Tech help',
    date: 'Sunday',
    time: '11:00 AM',
    location: 'Malviya Nagar, Jaipur',
    status: 'completed',
    volunteerId: 'u-vol-2',
    volunteerName: 'Amit P.',
    createdAt: '2026-10-24T14:15:00.000Z',
  },
  {
    id: 'req-4',
    seniorId: 'u-sen-4',
    seniorName: 'S. Gupta',
    requestedBy: 'u-sen-4',
    service: 'Errands',
    date: 'Tomorrow',
    time: '2:00 PM',
    location: 'Vaishali Nagar, Jaipur',
    status: 'pending',
    volunteerName: 'Not assigned',
    createdAt: '2026-10-27T09:00:00.000Z',
  },
];

const FALLBACK_MEMBERS: User[] = [
  {
    id: 'u-sen-1',
    name: 'Asha Devi',
    phone: '+91 98111 22334',
    role: 'senior',
    language: 'hi',
    unitId: 'unit-jaipur-1',
    status: 'active',
  },
  {
    id: 'u-vol-1',
    name: 'Riya Sharma',
    phone: '+91 98765 43210',
    role: 'volunteer',
    language: 'en',
    unitId: 'unit-jaipur-1',
    status: 'active',
  },
  {
    id: 'u-vol-2',
    name: 'Amit Patel',
    phone: '+91 98765 43211',
    role: 'volunteer',
    language: 'hi',
    unitId: 'unit-jaipur-1',
    status: 'active',
  },
  {
    id: 'u-vol-3',
    name: 'Priya Joshi',
    phone: '+91 98765 43212',
    role: 'volunteer',
    language: 'en',
    unitId: 'unit-jaipur-1',
    status: 'pending',
  },
  {
    id: 'u-sen-2',
    name: 'R. Kumar',
    phone: '+91 98222 55667',
    role: 'senior',
    language: 'en',
    unitId: 'unit-jaipur-1',
    status: 'active',
  },
];

const FALLBACK_VERIFICATIONS: Array<VerificationRecord & { user: Partial<User>; waitingTimeMs: number; waitingTimeDisplay: string }> = [
  {
    id: 'ver-meena-1',
    userId: 'u-sen-meena',
    status: 'in_review',
    method: 'manual_upload',
    idType: 'voter_id',
    idLast4: '5667',
    submittedAt: new Date(Date.now() - 50 * 3600 * 1000).toISOString(),
    documents: [
      {
        id: 'doc-meena-front',
        side: 'front',
        fileName: 'voter_id_front.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 1024 * 720,
        storedRef: 'sample_documents/sample_voter_id.png',
        fileData: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250"><rect width="100%" height="100%" fill="%23E0F2FE"/><text x="50%" y="40%" font-size="16" font-family="sans-serif" font-weight="bold" fill="%230369A1" dominant-baseline="middle" text-anchor="middle">SAMPLE VOTER ID: NOT REAL</text><text x="50%" y="60%" font-size="14" font-family="sans-serif" fill="%230284C7" dominant-baseline="middle" text-anchor="middle">Meena Patel • ECI-XXXX-5667</text></svg>',
      },
    ],
    user: {
      id: 'u-sen-meena',
      name: 'Meena Patel',
      phone: '+91 98444 55667',
      role: 'senior',
      roles: ['senior'],
      activeRole: 'senior',
      unitId: 'unit-jaipur-1',
      pincode: '302017',
      locality: 'Malviya Nagar',
    },
    waitingTimeMs: 50 * 3600 * 1000,
    waitingTimeDisplay: '2 days waiting',
    history: [
      {
        id: 'hist-m1',
        action: 'submitted',
        fromStatus: 'not_started',
        toStatus: 'in_review',
        performedBy: 'u-sen-meena',
        timestamp: new Date(Date.now() - 50 * 3600 * 1000).toISOString(),
        note: 'Uploaded Voter ID (Front)',
      },
    ],
  },
  {
    id: 'ver-ravi-1',
    userId: 'u-vol-ravi',
    status: 'needs_resubmission',
    method: 'manual_upload',
    idType: 'driving_licence',
    idLast4: '5566',
    submittedAt: new Date(Date.now() - 32 * 3600 * 1000).toISOString(),
    decisionReason: 'Photo blurry or details unreadable. Please re-upload a clear copy.',
    documents: [
      {
        id: 'doc-ravi-front',
        side: 'front',
        fileName: 'driving_licence_front.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 1024 * 650,
        storedRef: 'sample_documents/sample_driving_licence.png',
        fileData: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250"><rect width="100%" height="100%" fill="%23FEF3C7"/><text x="50%" y="40%" font-size="16" font-family="sans-serif" font-weight="bold" fill="%2392400E" dominant-baseline="middle" text-anchor="middle">SAMPLE DRIVING LICENCE: NOT REAL</text><text x="50%" y="60%" font-size="14" font-family="sans-serif" fill="%23B45309" dominant-baseline="middle" text-anchor="middle">Ravi Kumar • DL-RJ14-XXXX-5566</text></svg>',
      },
    ],
    user: {
      id: 'u-vol-ravi',
      name: 'Ravi Kumar',
      phone: '+91 98333 44556',
      role: 'volunteer',
      roles: ['volunteer'],
      activeRole: 'volunteer',
      unitId: 'unit-jaipur-1',
      pincode: '302017',
      locality: 'Malviya Nagar',
    },
    waitingTimeMs: 32 * 3600 * 1000,
    waitingTimeDisplay: '1 day waiting',
    history: [
      {
        id: 'hist-r1',
        action: 'submitted',
        fromStatus: 'not_started',
        toStatus: 'in_review',
        performedBy: 'u-vol-ravi',
        timestamp: new Date(Date.now() - 32 * 3600 * 1000).toISOString(),
      },
      {
        id: 'hist-r2',
        action: 'requested_resubmission',
        fromStatus: 'in_review',
        toStatus: 'needs_resubmission',
        performedBy: 'u-adm-1',
        timestamp: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
        reason: 'Photo blurry or details unreadable. Please re-upload a clear copy.',
      },
    ],
  },
  {
    id: 'ver-riya-1',
    userId: 'u-vol-1',
    status: 'verified',
    method: 'digilocker_demo',
    idType: 'aadhaar',
    idLast4: '1234',
    submittedAt: new Date(Date.now() - 72 * 3600 * 1000).toISOString(),
    decidedAt: new Date(Date.now() - 70 * 3600 * 1000).toISOString(),
    decidedBy: 'u-adm-1',
    documents: [],
    digilockerVerifiedPayload: {
      name: 'Riya Sharma',
      dob: '1998-05-14',
      idType: 'Aadhaar Card',
      maskedId: 'XXXX-XXXX-1234',
      verifiedAt: new Date(Date.now() - 70 * 3600 * 1000).toISOString(),
    },
    user: {
      id: 'u-vol-1',
      name: 'Riya Sharma',
      phone: '+91 98765 43210',
      role: 'volunteer',
      roles: ['volunteer'],
      activeRole: 'volunteer',
      unitId: 'unit-jaipur-1',
      pincode: '302017',
      locality: 'Malviya Nagar',
    },
    waitingTimeMs: 0,
    waitingTimeDisplay: 'Decided',
    history: [
      {
        id: 'hist-riya-1',
        action: 'digilocker_consent_verified',
        fromStatus: 'not_started',
        toStatus: 'verified',
        performedBy: 'u-vol-1',
        timestamp: new Date(Date.now() - 70 * 3600 * 1000).toISOString(),
        note: 'Auto-verified via simulated DigiLocker OAuth flow',
      },
    ],
  },
  {
    id: 'ver-dual-1',
    userId: 'u-dual-1',
    status: 'verified',
    method: 'assisted_by_admin',
    idType: 'aadhaar',
    idLast4: '6778',
    submittedAt: new Date(Date.now() - 96 * 3600 * 1000).toISOString(),
    decidedAt: new Date(Date.now() - 90 * 3600 * 1000).toISOString(),
    decidedBy: 'u-adm-1',
    assistedNote: 'In-person verification completed at Malviya Nagar community trust desk.',
    documents: [],
    user: {
      id: 'u-dual-1',
      name: 'Kailash Joshi',
      phone: '+91 98555 66778',
      role: 'volunteer',
      roles: ['senior', 'volunteer'],
      activeRole: 'volunteer',
      unitId: 'unit-jaipur-1',
      pincode: '302017',
      locality: 'Malviya Nagar',
    },
    waitingTimeMs: 0,
    waitingTimeDisplay: 'Decided',
    history: [
      {
        id: 'hist-dual-1',
        action: 'assisted_verification_recorded',
        fromStatus: 'not_started',
        toStatus: 'verified',
        performedBy: 'u-adm-1',
        timestamp: new Date(Date.now() - 90 * 3600 * 1000).toISOString(),
        note: 'Verified in person',
      },
    ],
  },
  {
    id: 'ver-delhi-1',
    userId: 'u-delhi-1',
    status: 'in_review',
    method: 'manual_upload',
    idType: 'aadhaar',
    idLast4: '8899',
    submittedAt: new Date(Date.now() - 15 * 3600 * 1000).toISOString(),
    documents: [
      {
        id: 'doc-delhi-front',
        side: 'front',
        fileName: 'aadhaar_delhi_front.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 1024 * 800,
        storedRef: 'sample_documents/sample_aadhaar.png',
        fileData: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250"><rect width="100%" height="100%" fill="%23DCFCE7"/><text x="50%" y="40%" font-size="16" font-family="sans-serif" font-weight="bold" fill="%2315803D" dominant-baseline="middle" text-anchor="middle">SAMPLE AADHAAR: NOT REAL</text><text x="50%" y="60%" font-size="14" font-family="sans-serif" fill="%23166534" dominant-baseline="middle" text-anchor="middle">Ramesh Sen • XXXX-XXXX-8899 (Delhi)</text></svg>',
      },
    ],
    user: {
      id: 'u-delhi-1',
      name: 'Ramesh Sen',
      phone: '+91 98999 11223',
      role: 'volunteer',
      roles: ['volunteer'],
      activeRole: 'volunteer',
      unitId: 'unit-delhi-1',
      pincode: '110001',
      locality: 'Connaught Place',
    },
    waitingTimeMs: 15 * 3600 * 1000,
    waitingTimeDisplay: '15 hours waiting',
    history: [
      {
        id: 'hist-delhi-1',
        action: 'submitted',
        fromStatus: 'not_started',
        toStatus: 'in_review',
        performedBy: 'u-delhi-1',
        timestamp: new Date(Date.now() - 15 * 3600 * 1000).toISOString(),
      },
    ],
  },
];

const FALLBACK_ACCESS_LOGS: DocumentAccessLog[] = [
  {
    id: 'log-1',
    verificationId: 'ver-ravi-1',
    docId: 'doc-ravi-front',
    adminId: 'u-adm-1',
    adminName: 'Sunil Verma',
    reason: 'Initial identity proof inspection',
    viewedAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
  },
];

export const adminApi = {
  async getSummary(unitIdOrTrustView?: string | boolean, isTrustAdminParam?: boolean): Promise<AdminSummary> {
    const isTrustAdmin = typeof unitIdOrTrustView === 'boolean' ? unitIdOrTrustView : !!isTrustAdminParam;
    const unitId = typeof unitIdOrTrustView === 'string' ? unitIdOrTrustView : 'unit-jaipur-1';

    try {
      const [res, queue, certs] = await Promise.all([
        fetch(`${API_BASE}/admin/summary?unitId=${unitId}`, {
          headers: {
            'x-mock-user-id': isTrustAdmin ? 'u-trust-adm-1' : 'u-adm-1',
            'x-mock-role': isTrustAdmin ? 'trust_admin' : 'unit_admin',
            'x-mock-unit-id': isTrustAdmin ? '' : unitId,
          },
        }),
        this.getVerificationQueue(undefined, isTrustAdmin).catch(() => []),
        this.getCertificates({ status: 'requested' }, isTrustAdmin).catch(() => []),
      ]);

      const pendingVerifications = queue.filter(
        (q) => q.status === 'in_review' || q.status === 'needs_resubmission'
      ).length;
      const pendingCertificates = certs.length;
      const totalWaitMs = queue.reduce((acc, q) => acc + (q.waitingTimeMs || 0), 0);
      const avgWaitMs = queue.length > 0 ? totalWaitMs / queue.length : 0;
      const avgWaitHours = Math.round((avgWaitMs / (1000 * 60 * 60)) * 10) / 10;
      const avgWaitDisplay =
        avgWaitHours >= 24
          ? `${Math.floor(avgWaitHours / 24)}d ${Math.floor(avgWaitHours % 24)}h`
          : `${avgWaitHours}h`;

      if (res.ok) {
        const json = await res.json();
        return {
          ...json.data,
          pendingVerifications,
          pendingCertificates,
          avgWaitHours,
          avgWaitDisplay,
        };
      }
    } catch {
      // Offline fallback
    }
    return FALLBACK_SUMMARY;
  },

  async getVerificationQueue(
    paramsOrTrustView?: { status?: string; unitId?: string } | boolean,
    isTrustAdminParam?: boolean
  ): Promise<VerificationQueueItem[]> {
    const isTrustAdmin = typeof paramsOrTrustView === 'boolean' ? paramsOrTrustView : !!isTrustAdminParam;
    const params = typeof paramsOrTrustView === 'object' ? paramsOrTrustView : undefined;

    try {
      const qs = new URLSearchParams();
      if (params?.status) qs.append('status', params.status);
      if (params?.unitId) qs.append('unitId', params.unitId);
      const res = await fetch(`${API_BASE}/admin/verification?${qs.toString()}`, {
        headers: {
          'x-mock-user-id': isTrustAdmin ? 'u-trust-adm-1' : 'u-adm-1',
          'x-mock-role': isTrustAdmin ? 'trust_admin' : 'unit_admin',
          'x-mock-unit-id': isTrustAdmin ? '' : 'unit-jaipur-1',
        },
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Offline fallback
    }

    let filtered = [...FALLBACK_VERIFICATIONS];
    if (!isTrustAdmin) {
      filtered = filtered.filter((v) => v.user?.unitId === 'unit-jaipur-1');
    }
    if (params?.status) {
      filtered = filtered.filter((v) => v.status === params.status);
    }
    if (params?.unitId) {
      filtered = filtered.filter((v) => v.user?.unitId === params.unitId);
    }
    return filtered;
  },

  async getVerificationById(id: string, isTrustAdmin?: boolean): Promise<VerificationRecord & { user?: Partial<User> }> {
    try {
      const res = await fetch(`${API_BASE}/admin/verification/${id}`, {
        headers: {
          'x-mock-user-id': isTrustAdmin ? 'u-trust-adm-1' : 'u-adm-1',
          'x-mock-role': isTrustAdmin ? 'trust_admin' : 'unit_admin',
          'x-mock-unit-id': isTrustAdmin ? '' : 'unit-jaipur-1',
        },
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Offline fallback
    }
    const found = FALLBACK_VERIFICATIONS.find((v) => v.id === id);
    if (!found) throw new Error(`Verification ${id} not found.`);
    return found;
  },

  async revealDocument(
    verificationId: string,
    docId: string,
    reason: string,
    isTrustAdmin?: boolean
  ): Promise<{ success: boolean; document: VerificationDocument; accessLog: DocumentAccessLog }> {
    try {
      const res = await fetch(`${API_BASE}/admin/verification/${verificationId}/document/${docId}/reveal`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-mock-user-id': isTrustAdmin ? 'u-trust-adm-1' : 'u-adm-1',
          'x-mock-role': isTrustAdmin ? 'trust_admin' : 'unit_admin',
          'x-mock-unit-id': isTrustAdmin ? '' : 'unit-jaipur-1',
        },
        body: JSON.stringify({ reason }),
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Offline fallback
    }

    const rec = FALLBACK_VERIFICATIONS.find((v) => v.id === verificationId);
    const doc = rec?.documents.find((d) => d.id === docId);
    const log: DocumentAccessLog = {
      id: `log-${Date.now()}`,
      verificationId,
      docId,
      adminId: isTrustAdmin ? 'u-trust-adm-1' : 'u-adm-1',
      adminName: isTrustAdmin ? 'National Trust Admin' : 'Sunil Verma',
      reason,
      viewedAt: new Date().toISOString(),
    };
    FALLBACK_ACCESS_LOGS.unshift(log);
    return {
      success: true,
      document: doc || {
        id: docId,
        side: 'front',
        fileName: 'sample_id.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 1024 * 500,
        storedRef: 'sample_documents/sample_id.png',
        fileData: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250"><rect width="100%" height="100%" fill="%23DCFCE7"/><text x="50%" y="50%" font-size="16" font-family="sans-serif" font-weight="bold" fill="%2315803D" dominant-baseline="middle" text-anchor="middle">SAMPLE ID: NOT REAL</text></svg>',
      },
      accessLog: log,
    };
  },

  async makeVerificationDecision(
    verificationId: string,
    payload: {
      decision: string;
      reason?: string;
      note?: string;
      adminChecklist?: AdminChecklist;
      assistedDetails?: { date: string; mode: string; note?: string };
    },
    isTrustAdmin?: boolean
  ): Promise<VerificationRecord> {
    try {
      const res = await fetch(`${API_BASE}/admin/verification/${verificationId}/decision`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-mock-user-id': isTrustAdmin ? 'u-trust-adm-1' : 'u-adm-1',
          'x-mock-role': isTrustAdmin ? 'trust_admin' : 'unit_admin',
          'x-mock-unit-id': isTrustAdmin ? '' : 'unit-jaipur-1',
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Offline fallback
    }

    const rec = FALLBACK_VERIFICATIONS.find((v) => v.id === verificationId);
    if (!rec) throw new Error('Record not found');

    let toStatus: VerificationStatus = rec.status;
    if (payload.decision === 'approve') toStatus = 'verified';
    else if (payload.decision === 'request_resubmission') toStatus = 'needs_resubmission';
    else if (payload.decision === 'reject') toStatus = 'rejected';
    else if (payload.decision === 'record_assisted') toStatus = 'verified';

    rec.status = toStatus;
    rec.decidedAt = new Date().toISOString();
    rec.decidedBy = isTrustAdmin ? 'u-trust-adm-1' : 'u-adm-1';
    rec.decisionReason = payload.reason || payload.note;
    rec.history.push({
      id: `hist-${Date.now()}`,
      action: payload.decision,
      fromStatus: rec.status,
      toStatus,
      performedBy: isTrustAdmin ? 'u-trust-adm-1' : 'u-adm-1',
      timestamp: new Date().toISOString(),
      reason: payload.reason,
      note: payload.note,
    });
    return rec;
  },

  async getVerificationLogs(
    verificationId: string,
    isTrustAdmin?: boolean
  ): Promise<{ accessLogs: DocumentAccessLog[]; history: VerificationHistoryItem[] }> {
    try {
      const res = await fetch(`${API_BASE}/admin/verification/${verificationId}/log`, {
        headers: {
          'x-mock-user-id': isTrustAdmin ? 'u-trust-adm-1' : 'u-adm-1',
          'x-mock-role': isTrustAdmin ? 'trust_admin' : 'unit_admin',
          'x-mock-unit-id': isTrustAdmin ? '' : 'unit-jaipur-1',
        },
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Offline fallback
    }

    const rec = FALLBACK_VERIFICATIONS.find((v) => v.id === verificationId);
    const logs = FALLBACK_ACCESS_LOGS.filter((l) => l.verificationId === verificationId);
    return {
      accessLogs: logs,
      history: rec?.history || [],
    };
  },

  async getMembers(): Promise<User[]> {
    try {
      const res = await fetch(`${API_BASE}/admin/members`, {
        headers: { 'x-mock-user-id': 'u-adm-1', 'x-mock-role': 'unit_admin' },
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Offline fallback
    }
    return FALLBACK_MEMBERS;
  },

  async addMember(member: {
    name: string;
    phone: string;
    role: string;
    unit?: string;
    city?: string;
    language?: 'en' | 'hi';
  }): Promise<User | null> {
    try {
      const res = await fetch(`${API_BASE}/admin/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-mock-user-id': 'u-adm-1',
          'x-mock-role': 'unit_admin',
        },
        body: JSON.stringify(member),
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Offline fallback
    }
    const cleanPhone = member.phone.replace(/\D/g, '');
    const newMember: User = {
      id: `u-${member.role.slice(0, 3)}-${Date.now()}`,
      name: member.name,
      phone: member.phone.startsWith('+91') ? member.phone : `+91 ${cleanPhone.slice(-10)}`,
      role: member.role as any,
      language: member.language || 'en',
      unitId: member.unit || 'unit-jaipur-1',
      status: 'active',
    };
    FALLBACK_MEMBERS.unshift(newMember);
    return newMember;
  },

  async importMembers(members: Array<{
    name: string;
    phone: string;
    role: string;
    unit?: string;
    city?: string;
    language?: 'en' | 'hi';
  }>): Promise<User[]> {
    try {
      const res = await fetch(`${API_BASE}/admin/members/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-mock-user-id': 'u-adm-1',
          'x-mock-role': 'unit_admin',
        },
        body: JSON.stringify({ members }),
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Offline fallback
    }
    const created: User[] = members.map((m, idx) => {
      const cleanPhone = m.phone.replace(/\D/g, '');
      return {
        id: `u-${m.role.slice(0, 3)}-${Date.now()}-${idx}`,
        name: m.name,
        phone: m.phone.startsWith('+91') ? m.phone : `+91 ${cleanPhone.slice(-10)}`,
        role: m.role as any,
        language: m.language || 'en',
        unitId: m.unit || 'unit-jaipur-1',
        status: 'active',
      };
    });
    FALLBACK_MEMBERS.unshift(...created);
    return created;
  },

  async updateMemberStatus(id: string, status: User['status']): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/admin/members/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-mock-user-id': 'u-adm-1',
          'x-mock-role': 'unit_admin',
        },
        body: JSON.stringify({ status }),
      });
      return res.ok;
    } catch {
      return true;
    }
  },

  async getRequests(): Promise<HelpRequest[]> {
    try {
      const res = await fetch(`${API_BASE}/requests`, {
        headers: { 'x-mock-user-id': 'u-adm-1', 'x-mock-role': 'unit_admin' },
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Offline fallback
    }
    return FALLBACK_REQUESTS;
  },

  async assignVolunteer(requestId: string, volunteerId: string): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/requests/${requestId}/accept`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-mock-user-id': volunteerId,
          'x-mock-role': 'volunteer',
        },
      });
      return res.ok;
    } catch {
      return true;
    }
  },

  async getReports(): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/admin/reports`, {
        headers: { 'x-mock-user-id': 'u-adm-1', 'x-mock-role': 'unit_admin' },
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Fallback
    }
    return {
      totalRequests: 4,
      totalVisits: 3,
      totalCreditsTransacted: 4,
      requests: FALLBACK_REQUESTS,
    };
  },

  async getImpactReport(params?: {
    unitId?: string;
    from?: string;
    to?: string;
    isTrustAdmin?: boolean;
  }): Promise<AdminImpactReport> {
    const isTrust = !!params?.isTrustAdmin;
    const query = new URLSearchParams();
    if (params?.unitId && params.unitId !== 'all') {
      query.append('unit', params.unitId);
    }
    if (params?.from) query.append('from', params.from);
    if (params?.to) query.append('to', params.to);

    const qs = query.toString() ? `?${query.toString()}` : '';

    try {
      const res = await fetch(`${API_BASE}/admin/impact${qs}`, {
        headers: {
          'x-mock-user-id': isTrust ? 'u-adm-trust' : 'u-adm-1',
          'x-mock-role': isTrust ? 'trust_admin' : 'unit_admin',
          'x-mock-unit-id': 'unit-jaipur-1',
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.report) return json.report;
      }
    } catch {
      // Offline fallback
    }

    // Default synthetic fallback aligned with dashboard numbers
    return {
      unitId: params?.unitId || 'unit-jaipur-1',
      from: params?.from,
      to: params?.to,
      totals: {
        totalHours: 138,
        totalVisits: 64,
        distinctSeniorsHelped: 42,
        activeVolunteers: 28,
      },
      monthlyTrend: [
        { month: '2026-08', hours: 32, visits: 14, activeVolunteers: 12 },
        { month: '2026-09', hours: 48, visits: 22, activeVolunteers: 18 },
        { month: '2026-10', hours: 58, visits: 28, activeVolunteers: 24 },
      ],
      visitsByService: {
        company: 31,
        errands: 18,
        hospital_visit: 9,
        tech_help: 6,
      },
      unmetNeedsByPincode: [
        { pincode: '302015', locality: 'Bapu Nagar, Jaipur', openRequests: '<5', verifiedVolunteers: 12 },
        { pincode: '302017', locality: 'Malviya Nagar, Jaipur', openRequests: 6, verifiedVolunteers: '<5' },
        { pincode: '302004', locality: 'Adarsh Nagar, Jaipur', openRequests: '<5', verifiedVolunteers: 8 },
        { pincode: '302020', locality: 'Mansarovar, Jaipur', openRequests: 8, verifiedVolunteers: '<5' },
      ],
      medianTimeToAcceptMinutes: 24,
      unassignedRequests: '<5',
      privacyNotice: 'Counts under 5 are masked as <5 for privacy protection (TBI Privacy by Design).',
    };
  },

  async getCertificates(
    params?: { status?: CertificateRequestStatus | 'all'; unitId?: string; search?: string; from?: string; to?: string },
    isTrustAdmin?: boolean
  ): Promise<CertificateRequest[]> {
    try {
      const query = new URLSearchParams();
      if (params?.status && params.status !== 'all') query.append('status', params.status);
      if (params?.unitId) query.append('unit', params.unitId);
      if (params?.search) query.append('search', params.search);
      if (params?.from) query.append('from', params.from);
      if (params?.to) query.append('to', params.to);

      const qs = query.toString() ? `?${query.toString()}` : '';
      const res = await fetch(`${API_BASE}/admin/certificates${qs}`, {
        headers: {
          'x-mock-user-id': isTrustAdmin ? 'u-trust-adm-1' : 'u-adm-1',
          'x-mock-role': isTrustAdmin ? 'trust_admin' : 'unit_admin',
          'x-mock-unit-id': isTrustAdmin ? '' : (params?.unitId || 'unit-jaipur-1'),
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.requests) return json.requests;
      }
    } catch {
      // Offline fallback
    }
    return FALLBACK_CERTIFICATE_REQUESTS.filter((req) => {
      if (params?.status && params.status !== 'all' && req.status !== params.status) return false;
      if (!isTrustAdmin && req.unitId !== 'unit-jaipur-1') return false;
      if (params?.search) {
        const q = params.search.toLowerCase();
        const matchName = req.volunteerName?.toLowerCase().includes(q);
        const matchNum = req.certificateNumber?.toLowerCase().includes(q);
        if (!matchName && !matchNum) return false;
      }
      return true;
    });
  },

  async getCertificateById(id: string, isTrustAdmin?: boolean): Promise<CertificateRequest> {
    try {
      const res = await fetch(`${API_BASE}/admin/certificates/${id}`, {
        headers: {
          'x-mock-user-id': isTrustAdmin ? 'u-trust-adm-1' : 'u-adm-1',
          'x-mock-role': isTrustAdmin ? 'trust_admin' : 'unit_admin',
          'x-mock-unit-id': isTrustAdmin ? '' : 'unit-jaipur-1',
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.request) return json.request;
      }
    } catch {
      // Offline fallback
    }
    const found = FALLBACK_CERTIFICATE_REQUESTS.find((c) => c.id === id);
    if (!found) throw new Error('Certificate request not found');
    return found;
  },

  async decideCertificate(
    id: string,
    decision: 'approved' | 'rejected',
    payload?: { decisionReason?: string; overrideNote?: string },
    isTrustAdmin?: boolean
  ): Promise<CertificateRequest> {
    try {
      const res = await fetch(`${API_BASE}/admin/certificates/${id}/decision`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-mock-user-id': isTrustAdmin ? 'u-trust-adm-1' : 'u-adm-1',
          'x-mock-role': isTrustAdmin ? 'trust_admin' : 'unit_admin',
          'x-mock-unit-id': isTrustAdmin ? '' : 'unit-jaipur-1',
        },
        body: JSON.stringify({
          decision,
          overrideNote: payload?.overrideNote,
          decisionReason: payload?.decisionReason,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.request) return json.request;
      } else {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to submit certificate decision');
      }
    } catch (err: any) {
      if (!err.message?.includes('Failed to fetch')) throw err;
    }
    const item = FALLBACK_CERTIFICATE_REQUESTS.find((c) => c.id === id);
    if (!item) throw new Error('Certificate request not found');
    item.status = decision;
    item.decidedAt = new Date().toISOString();
    item.decidedBy = isTrustAdmin ? 'u-trust-adm-1' : 'u-adm-1';
    if (decision === 'approved') {
      item.certificateNumber = item.certificateNumber || `TBI-CERT-2026-${String(Math.floor(Math.random() * 9000) + 1000)}`;
      item.issuedMinutesSnapshot = item.hoursAtRequest;
    } else {
      item.decisionReason = payload?.decisionReason || 'Rejected';
    }
    return item;
  },

  async revokeCertificate(id: string, reason: string, isTrustAdmin?: boolean): Promise<CertificateRequest> {
    try {
      const res = await fetch(`${API_BASE}/admin/certificates/${id}/revoke`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-mock-user-id': isTrustAdmin ? 'u-trust-adm-1' : 'u-adm-1',
          'x-mock-role': isTrustAdmin ? 'trust_admin' : 'unit_admin',
          'x-mock-unit-id': isTrustAdmin ? '' : 'unit-jaipur-1',
        },
        body: JSON.stringify({ reason }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.request) return json.request;
      } else {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to revoke certificate');
      }
    } catch (err: any) {
      if (!err.message?.includes('Failed to fetch')) throw err;
    }
    const item = FALLBACK_CERTIFICATE_REQUESTS.find((c) => c.id === id);
    if (!item) throw new Error('Certificate request not found');
    item.status = 'revoked';
    item.decisionReason = reason;
    item.decidedAt = new Date().toISOString();
    item.decidedBy = isTrustAdmin ? 'u-trust-adm-1' : 'u-adm-1';
    return item;
  },

  async verifyCertificate(certificateNumber: string): Promise<CertificateVerificationResult> {
    try {
      const res = await fetch(`${API_BASE}/admin/certificates/verify/${encodeURIComponent(certificateNumber.trim())}`);
      if (res.ok) {
        const json = await res.json();
        if (json.verification) return json.verification;
      }
    } catch {
      // Offline fallback
    }
    const found = FALLBACK_CERTIFICATE_REQUESTS.find(
      (c) => c.certificateNumber?.toUpperCase() === certificateNumber.trim().toUpperCase()
    );
    if (!found) {
      return { status: 'not_found', message: 'Certificate number not found in registry.' };
    }
    const volName = found.volunteerName || 'Volunteer';
    const parts = volName.split(' ');
    const displayName = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : volName;
    if (found.status === 'revoked') {
      return {
        status: 'revoked',
        certificateNumber: found.certificateNumber,
        volunteerDisplayName: displayName,
        revokedAt: found.decidedAt || found.updatedAt,
        reason: found.decisionReason || 'Revoked by administration',
        sample: true,
      };
    }
    return {
      status: 'valid',
      certificateNumber: found.certificateNumber,
      volunteerDisplayName: displayName,
      hours: Math.round(found.hoursAtRequest / 60),
      issueDate: found.decidedAt
        ? new Date(found.decidedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
        : '21 Oct 2026',
      unit: 'Jaipur Unit',
      sample: true,
    };
  },

  async getLiveVisits(isTrustAdmin?: boolean): Promise<{ visits: LiveVisitAdminSummary[]; simulated: boolean; timestamp: string }> {
    try {
      const res = await fetch(`${API_BASE}/admin/live-visits`, {
        headers: {
          'x-mock-user-id': isTrustAdmin ? 'u-adm-trust' : 'u-adm-1',
          'x-mock-role': isTrustAdmin ? 'trust_admin' : 'unit_admin',
          'x-mock-unit-id': isTrustAdmin ? '' : 'unit-jaipur-1',
        },
      });
      if (res.ok) {
        const json = await res.json();
        return {
          visits: json.visits || [],
          simulated: json.simulated ?? true,
          timestamp: json.timestamp || new Date().toISOString(),
        };
      }
    } catch {
      // Offline fallback
    }

    const visits = isTrustAdmin
      ? FALLBACK_LIVE_VISITS
      : FALLBACK_LIVE_VISITS.filter((v) => v.unitId === 'unit-jaipur-1');

    return {
      visits,
      simulated: true,
      timestamp: new Date().toISOString(),
    };
  },

  async sendCheckinNudge(visitId: string, isTrustAdmin?: boolean): Promise<{ success: boolean; message: string }> {
    try {
      const res = await fetch(`${API_BASE}/admin/live-visits/${visitId}/nudge`, {
        method: 'POST',
        headers: {
          'x-mock-user-id': isTrustAdmin ? 'u-adm-trust' : 'u-adm-1',
          'x-mock-role': isTrustAdmin ? 'trust_admin' : 'unit_admin',
          'x-mock-unit-id': isTrustAdmin ? '' : 'unit-jaipur-1',
        },
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Offline fallback
    }
    return { success: true, message: 'Check-in nudge sent successfully.' };
  },

  async getLiveVisitsAccessLog(isTrustAdmin?: boolean): Promise<{ logs: LiveMapAccessLog[] }> {
    try {
      const res = await fetch(`${API_BASE}/admin/live-visits/log`, {
        headers: {
          'x-mock-user-id': isTrustAdmin ? 'u-adm-trust' : 'u-adm-1',
          'x-mock-role': isTrustAdmin ? 'trust_admin' : 'unit_admin',
          'x-mock-unit-id': isTrustAdmin ? '' : 'unit-jaipur-1',
        },
      });
      if (res.ok) {
        const json = await res.json();
        return { logs: json.logs || [] };
      }
    } catch {
      // Offline fallback
    }
    return {
      logs: [
        {
          id: 'log-seed-1',
          adminId: isTrustAdmin ? 'u-adm-trust' : 'u-adm-1',
          adminName: isTrustAdmin ? 'Trust Admin' : 'Jaipur Admin',
          adminUnitId: isTrustAdmin ? undefined : 'unit-jaipur-1',
          action: 'view_live_map',
          timestamp: new Date().toISOString(),
        },
      ],
    };
  },
};

const FALLBACK_LIVE_VISITS: LiveVisitAdminSummary[] = [
  {
    visitId: 'vis-live-1',
    requestId: 'req-live-1',
    unitId: 'unit-jaipur-1',
    volunteerId: 'u-vol-1',
    volunteerName: 'Riya S.',
    volunteerPhone: '+91 98765 43210',
    isVolunteerVerified: true,
    seniorId: 'u-sen-1',
    seniorDisplayName: 'Asha D.',
    seniorPhone: '+91 98290 12345',
    service: 'Company visit',
    status: 'in_progress',
    checkInAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
    approximateArea: 'Bapu Nagar, Jaipur',
    destinationLat: 26.892,
    destinationLng: 75.815,
    currentLocation: {
      lat: 26.8922,
      lng: 75.8148,
      updatedAt: new Date(Date.now() - 10 * 1000).toISOString(),
      source: 'simulated',
    },
    signalLost: false,
    overdue: false,
    sos: false,
    notes: 'Enjoying afternoon reading and conversation',
  },
  {
    visitId: 'vis-live-sos',
    requestId: 'req-live-2',
    unitId: 'unit-jaipur-1',
    volunteerId: 'u-vol-2',
    volunteerName: 'Amit P.',
    volunteerPhone: '+91 98765 43211',
    isVolunteerVerified: true,
    seniorId: 'u-sen-2',
    seniorDisplayName: 'R. K.',
    seniorPhone: '+91 98290 23456',
    service: 'Hospital visit',
    status: 'on_the_way',
    startedRouteAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    approximateArea: 'Malviya Nagar, Jaipur',
    destinationLat: 26.853,
    destinationLng: 75.819,
    currentLocation: {
      lat: 26.858,
      lng: 75.814,
      updatedAt: new Date(Date.now() - 30 * 1000).toISOString(),
      source: 'simulated',
    },
    signalLost: false,
    overdue: false,
    sos: true,
    notes: 'Hospital escort assistance',
  },
  {
    visitId: 'vis-live-lost',
    requestId: 'req-live-3',
    unitId: 'unit-jaipur-1',
    volunteerId: 'u-vol-nisha',
    volunteerName: 'Nisha P.',
    volunteerPhone: '+91 98765 43299',
    isVolunteerVerified: true,
    seniorId: 'u-sen-3',
    seniorDisplayName: 'M. S.',
    seniorPhone: '+91 98290 34567',
    service: 'Tech & Phone help',
    status: 'in_progress',
    checkInAt: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
    approximateArea: 'Tonk Road, Jaipur',
    destinationLat: 26.87,
    destinationLng: 75.8,
    currentLocation: {
      lat: 26.868,
      lng: 75.795,
      updatedAt: new Date(Date.now() - 195 * 1000).toISOString(),
      source: 'simulated',
    },
    signalLost: true,
    overdue: false,
    sos: false,
    notes: 'Helping with digital banking app setup',
  },
  {
    visitId: 'vis-live-delhi',
    requestId: 'req-live-4',
    unitId: 'unit-delhi-1',
    volunteerId: 'u-vol-delhi-1',
    volunteerName: 'Pooja M.',
    volunteerPhone: '+91 98100 11223',
    isVolunteerVerified: true,
    seniorId: 'u-sen-4',
    seniorDisplayName: 'S. G.',
    seniorPhone: '+91 98111 45678',
    service: 'Errands',
    status: 'on_the_way',
    startedRouteAt: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
    approximateArea: 'Hauz Khas, New Delhi',
    destinationLat: 28.5494,
    destinationLng: 77.2001,
    currentLocation: {
      lat: 28.54,
      lng: 77.195,
      updatedAt: new Date(Date.now() - 25 * 1000).toISOString(),
      source: 'simulated',
    },
    signalLost: false,
    overdue: false,
    sos: false,
    notes: 'Pharmacy pickup',
  },
];

const FALLBACK_CERTIFICATE_REQUESTS: CertificateRequest[] = [
  {
    id: 'cr-amit-1',
    volunteerId: 'u-vol-2',
    volunteerName: 'Amit Patel',
    unitId: 'unit-jaipur-1',
    status: 'requested',
    requestedAt: '2026-10-25T10:00:00.000Z',
    hoursAtRequest: 720,
    visitsAtRequest: 4,
    periodFrom: '2026-08-10T14:00:00.000Z',
    periodTo: '2026-10-24T14:00:00.000Z',
    verificationStatusAtRequest: 'verified',
    adminChecklist: {
      hoursMatchLedger: true,
      identityVerified: true,
      noOpenConcern: true,
      notSuspended: true,
    },
    history: [
      {
        id: 'h-cr-1',
        action: 'requested',
        toStatus: 'requested',
        performedBy: 'u-vol-2',
        timestamp: '2026-10-25T10:00:00.000Z',
      },
    ],
    createdAt: '2026-10-25T10:00:00.000Z',
    updatedAt: '2026-10-25T10:00:00.000Z',
  },
  {
    id: 'cr-nisha-1',
    volunteerId: 'u-vol-nisha',
    volunteerName: 'Nisha Patel',
    unitId: 'unit-jaipur-1',
    status: 'approved',
    requestedAt: '2026-10-20T09:00:00.000Z',
    hoursAtRequest: 900,
    visitsAtRequest: 5,
    periodFrom: '2026-07-20T14:00:00.000Z',
    periodTo: '2026-10-18T13:00:00.000Z',
    verificationStatusAtRequest: 'verified',
    adminChecklist: {
      hoursMatchLedger: true,
      identityVerified: true,
      noOpenConcern: true,
      notSuspended: true,
    },
    decidedBy: 'u-adm-1',
    decidedAt: '2026-10-21T11:00:00.000Z',
    certificateNumber: 'TBI-CERT-2026-0001',
    issuedMinutesSnapshot: 900,
    history: [
      {
        id: 'h-cr-2',
        action: 'requested',
        toStatus: 'requested',
        performedBy: 'u-vol-nisha',
        timestamp: '2026-10-20T09:00:00.000Z',
      },
      {
        id: 'h-cr-3',
        action: 'approved',
        fromStatus: 'requested',
        toStatus: 'approved',
        performedBy: 'u-adm-1',
        timestamp: '2026-10-21T11:00:00.000Z',
      },
    ],
    createdAt: '2026-10-20T09:00:00.000Z',
    updatedAt: '2026-10-21T11:00:00.000Z',
  },
  {
    id: 'cr-karan-1',
    volunteerId: 'u-vol-karan',
    volunteerName: 'Karan Mehra',
    unitId: 'unit-jaipur-1',
    status: 'rejected',
    requestedAt: '2026-10-22T14:00:00.000Z',
    hoursAtRequest: 360,
    visitsAtRequest: 2,
    periodFrom: '2026-09-15T15:00:00.000Z',
    periodTo: '2026-10-20T13:00:00.000Z',
    verificationStatusAtRequest: 'verified',
    adminChecklist: {
      hoursMatchLedger: false,
      identityVerified: true,
      noOpenConcern: true,
      notSuspended: true,
    },
    decidedBy: 'u-adm-1',
    decidedAt: '2026-10-23T10:00:00.000Z',
    decisionReason: 'Please complete 10 hours first',
    history: [
      {
        id: 'h-cr-4',
        action: 'requested',
        toStatus: 'requested',
        performedBy: 'u-vol-karan',
        timestamp: '2026-10-22T14:00:00.000Z',
      },
      {
        id: 'h-cr-5',
        action: 'rejected',
        fromStatus: 'requested',
        toStatus: 'rejected',
        performedBy: 'u-adm-1',
        timestamp: '2026-10-23T10:00:00.000Z',
        reason: 'Please complete 10 hours first',
      },
    ],
    createdAt: '2026-10-22T14:00:00.000Z',
    updatedAt: '2026-10-23T10:00:00.000Z',
  },
];

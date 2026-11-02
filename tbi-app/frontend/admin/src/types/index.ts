export type UserRole = 'senior' | 'family' | 'volunteer' | 'unit_admin' | 'trust_admin';
export type UserStatus = 'pending' | 'active' | 'suspended';
export type BackgroundCheckStatus = 'not_started' | 'in_progress' | 'cleared' | 'flagged';
export type AdminTab = 'dashboard' | 'members' | 'verification' | 'requests' | 'visits' | 'reports' | 'donations' | 'impact' | 'certificates' | 'live-visits';

export interface AdminImpactReport {
  unitId?: string;
  from?: string;
  to?: string;
  totals: {
    totalHours: number | string;
    totalVisits: number | string;
    distinctSeniorsHelped: number | string;
    activeVolunteers: number | string;
  };
  monthlyTrend: Array<{
    month: string;
    hours: number | string;
    visits: number | string;
    activeVolunteers: number | string;
  }>;
  visitsByService: {
    company: number | string;
    errands: number | string;
    hospital_visit: number | string;
    tech_help: number | string;
  };
  unmetNeedsByPincode: Array<{
    pincode: string;
    locality?: string;
    openRequests: number | string;
    verifiedVolunteers: number | string;
  }>;
  medianTimeToAcceptMinutes: number | string;
  unassignedRequests: number | string;
  privacyNotice: string;
}

export type VerificationStatus =
  | 'not_started'
  | 'in_review'
  | 'verified'
  | 'needs_resubmission'
  | 'rejected';

export type VerificationMethod =
  | 'digilocker_demo'
  | 'manual_upload'
  | 'assisted_by_admin';

export type IdType =
  | 'aadhaar'
  | 'voter_id'
  | 'driving_licence'
  | 'other_govt_id';

export type DocumentSide = 'front' | 'back';

export interface VerificationDocument {
  id: string;
  side: DocumentSide;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storedRef: string;
  fileData?: string;
  revealedAt?: string;
  revealedBy?: string;
}

export interface AdminChecklist {
  nameMatches: boolean;
  photoClear: boolean;
  notExpired: boolean;
  detailsLegible: boolean;
}

export interface VerificationHistoryItem {
  id: string;
  action: string;
  fromStatus?: VerificationStatus;
  toStatus: VerificationStatus;
  performedBy: string;
  timestamp: string;
  reason?: string;
  note?: string;
}

export interface VerificationRecord {
  id: string;
  userId: string;
  status: VerificationStatus;
  method: VerificationMethod;
  idType: IdType;
  idLast4: string;
  documents: VerificationDocument[];
  submittedAt: string;
  decidedAt?: string;
  decidedBy?: string;
  decisionReason?: string;
  adminChecklist?: AdminChecklist;
  assistedNote?: string;
  history: VerificationHistoryItem[];
  digilockerVerifiedPayload?: {
    name: string;
    dob: string;
    idType: string;
    maskedId: string;
    verifiedAt: string;
  };
}

export interface DocumentAccessLog {
  id: string;
  verificationId: string;
  docId: string;
  adminId: string;
  adminName?: string;
  reason: string;
  viewedAt: string;
}

export interface VerificationQueueItem extends VerificationRecord {
  user: Partial<User>;
  waitingTimeMs: number;
  waitingTimeDisplay: string;
  waitingHours?: number;
}

export interface ActivityLogItem {
  id: string;
  timestamp: string;
  adminName: string;
  action: string;
  notes?: string;
}

export interface VerificationChecklist {
  phoneVerified: boolean;
  idProofVerified: boolean;
  idProofDocType: string;
  addressVerified: boolean;
  backgroundCheckStatus: BackgroundCheckStatus;
  backgroundCheckNotes?: string;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  roles?: UserRole[];
  activeRole?: UserRole;
  language: 'en' | 'hi';
  unitId: string;
  pincode?: string;
  locality?: string;
  status: UserStatus;
  verificationStatus?: VerificationStatus;
  joinedDate?: string;
  address?: string;
  trustedCircleCount?: number;
  emergencyContact?: {
    name: string;
    relation: string;
    phone: string;
  };
  linkedMembers?: Array<{
    name: string;
    role: string;
    relation: string;
  }>;
  visitHistory?: Array<{
    id: string;
    date: string;
    service: string;
    partnerName: string;
    durationHours: number;
    rating?: number;
  }>;
  rating?: number;
  reviewsCount?: number;
  verification?: VerificationChecklist;
  activityLog?: ActivityLogItem[];
}

export type RequestStatus = 'pending' | 'matched' | 'in_progress' | 'completed' | 'cancelled';

export interface HelpRequest {
  id: string;
  seniorId: string;
  seniorName?: string;
  requestedBy: string;
  service: string;
  date: string;
  time: string;
  notes?: string;
  location: string;
  distanceKm?: number;
  status: RequestStatus;
  volunteerId?: string;
  volunteerName?: string;
  createdAt: string;
}

export type VisitStatus =
  | 'accepted'
  | 'on_the_way'
  | 'arrived'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface Visit {
  id: string;
  requestId: string;
  volunteerId: string;
  seniorId: string;
  seniorName?: string;
  volunteerName?: string;
  service?: string;
  time?: string;
  status?: VisitStatus;
  checkInAt?: string;
  checkOutAt?: string;
  durationMinutes: number;
  duration?: string;
  notes?: string;
  rating?: number;
  code?: string;
  concernReported?: boolean;
}

export interface AdminSummary {
  unitId: string;
  unitName: string;
  pendingApprovals: number;
  openRequests: number;
  visitsThisMonth: number;
  hoursServed: number;
  pendingVerifications?: number;
  pendingCertificates?: number;
  avgWaitDisplay?: string;
  avgWaitHours?: number;
}

export interface Donation {
  id: string;
  donorName: string;
  amount: number;
  amountWords: string;
  method: string;
  receiptNo: string;
  date: string;
  panMasked: string;
  taxRegistration80G: string;
  createdAt: string;
}

// STAGE 13-3: CERTIFICATE MANAGEMENT
export type CertificateRequestStatus = 'requested' | 'approved' | 'rejected' | 'revoked';

export interface CertificateAdminChecklist {
  hoursMatchLedger: boolean;
  identityVerified: boolean;
  noOpenConcern: boolean;
  notSuspended: boolean;
}

export interface CertificateHistoryEntry {
  id: string;
  action: string;
  fromStatus?: CertificateRequestStatus;
  toStatus: CertificateRequestStatus;
  performedBy: string;
  timestamp: string;
  reason?: string;
  note?: string;
}

export interface CertificateRequest {
  id: string;
  volunteerId: string;
  volunteerName?: string;
  unitId: string;
  status: CertificateRequestStatus;
  requestedAt: string;
  hoursAtRequest: number; // in minutes
  visitsAtRequest: number;
  periodFrom: string;
  periodTo: string;
  verificationStatusAtRequest: string;
  adminChecklist: CertificateAdminChecklist;
  overrideNote?: string;
  decisionReason?: string;
  decidedBy?: string;
  decidedAt?: string;
  certificateNumber?: string;
  issuedMinutesSnapshot?: number;
  history: CertificateHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface CertificateVerificationResult {
  valid?: boolean;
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
}

// ==========================================
// LIVE VISITS & MAP TYPES
// ==========================================

export interface LiveVisitAdminSummary {
  visitId: string;
  requestId: string;
  unitId: string;
  volunteerId: string;
  volunteerName: string; // First L. format
  volunteerPhone: string;
  isVolunteerVerified: boolean;
  seniorId: string;
  seniorDisplayName: string; // First L. format
  seniorPhone: string;
  service: string;
  status: 'accepted' | 'on_the_way' | 'arrived' | 'in_progress' | 'completed' | 'cancelled';
  startedRouteAt?: string;
  arrivedAt?: string;
  checkInAt?: string;
  approximateArea: string; // approximate area only e.g. "Bapu Nagar, Jaipur" - NEVER exact address
  destinationLat?: number;
  destinationLng?: number;
  currentLocation?: {
    lat: number;
    lng: number;
    updatedAt: string;
    source: 'simulated' | 'device';
  };
  signalLost: boolean;
  overdue: boolean;
  sos: boolean;
  notes?: string;
}

export interface LiveMapAccessLog {
  id: string;
  adminId: string;
  adminName: string;
  adminUnitId?: string;
  volunteerId?: string;
  visitId?: string;
  action: 'view_live_map' | 'view_volunteer_location' | 'send_checkin_nudge';
  timestamp: string;
}

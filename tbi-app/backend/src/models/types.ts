export type UserRole = 'senior' | 'family' | 'volunteer' | 'unit_admin' | 'trust_admin';
export type MobileRole = 'senior' | 'volunteer' | 'family';
export type UserLanguage = 'en' | 'hi';
export type UserStatus = 'pending' | 'active' | 'suspended';

export interface EmergencyContact {
  id?: string;
  name: string;
  phone: string;
  relation: string; // 'family' | 'neighbour' | 'friend' | string
  receiveSosAlerts?: boolean; // default true
  seeVisitStatus?: boolean; // default false (only with senior consent)
  inviteStatus?: 'pending' | 'accepted'; // mock invite state
  createdAt?: string;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  roles?: MobileRole[];
  activeRole?: UserRole;
  language: UserLanguage;
  pincode?: string;
  locality?: string;
  unitId: string;
  status: UserStatus;
  emergencyContacts: EmergencyContact[];
  consentShareVisitsWithFamily?: boolean;
  familySeniorId?: string;
  pinHash?: string;
  pinSalt?: string;
  pinFailedCount?: number;
  pinLockedUntil?: string;
  isVerified?: boolean;
  verificationStatus?: VerificationStatus;
}

export interface Unit {
  id: string;
  name: string;
  city: string;
  state: string;
}

export type ServiceType =
  | 'company'
  | 'errands'
  | 'hospital_visit'
  | 'tech_help';

export type RequestStatus =
  | 'pending'
  | 'awaiting_verification'
  | 'matched'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface HelpRequest {
  id: string;
  seniorId: string;
  seniorName?: string;
  requestedBy: string; // User ID
  service: ServiceType;
  date: string;
  time: string;
  notes?: string;
  location: string;
  exactAddress?: string;
  approximateArea?: string;
  distanceKm?: number;
  status: RequestStatus;
  awaitingVerification?: boolean;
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
  service?: ServiceType;
  status: VisitStatus;
  startedRouteAt?: string;
  arrivedAt?: string;
  checkInAt?: string;
  checkOutAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  durationMinutes: number;
  notes?: string;
  rating?: number;
  concernReported?: boolean;
  concernNotes?: string;
  checkInCode?: string;
  visitCode?: string;
  otpExpiresAt?: string;
  otpAttempts?: number;
  otpLocked?: boolean;
  exactAddress?: string;
  approximateArea?: string;
  locationSharingEnabled?: boolean;
  sos?: boolean;
  sosTriggeredAt?: string;
  destinationLat?: number;
  destinationLng?: number;
}

export type CreditType = 'earned' | 'spent' | 'gift';

export interface CreditEntry {
  id: string;
  userId: string;
  hours: number; // positive for earned, negative for spent
  minutes?: number; // stored as integer
  durationDisplay?: string; // e.g. "+0h 02m"
  type: CreditType;
  visitId?: string;
  description: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  read: boolean;
  type?:
    | 'verification_submitted'
    | 'verification_approved'
    | 'verification_needs_resubmission'
    | 'verification_rejected'
    | string;
  createdAt: string;
}

export interface Donation {
  id: string;
  donorName: string;
  amount: number;
  method: 'upi' | 'card';
  receiptNo: string;
  createdAt: string;
}

export interface AdminSummary {
  unitId?: string;
  unitName?: string;
  pendingApprovals: number;
  openRequests: number;
  visitsThisMonth: number;
  hoursServed: number;
}

// ==========================================
// STAGE 12-1: IDENTITY VERIFICATION FOUNDATION
// ==========================================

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
  fileData?: string; // Stored in-memory/temp for sample verification preview upon reveal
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
  idLast4: string; // Only last 4 digits stored for privacy by design
  documents: VerificationDocument[];
  submittedAt: string;
  decidedAt?: string;
  decidedBy?: string;
  decisionReason?: string;
  adminChecklist?: AdminChecklist;
  assistedNote?: string;
  history: VerificationHistoryItem[];
}

export interface DocumentAccessLog {
  id: string;
  verificationId: string;
  docId: string;
  adminId: string;
  reason: string;
  viewedAt: string;
}

// ==========================================
// STAGE 13-1: IMPACT, BADGES, CERTIFICATES & THANK-YOU NOTES
// ==========================================

export interface ThankYouNote {
  id: string;
  visitId: string;
  fromSeniorId: string;
  fromSeniorName?: string;
  toVolunteerId: string;
  text: string;
  presetKey?: string;
  createdAt: string;
  hiddenByVolunteer: boolean;
}

export interface BadgeDefinition {
  id: string;
  name: string;
  nameHi: string;
  description: string;
  thresholdHours: number;
  thresholdVisits?: number;
  tier: 'bronze' | 'silver' | 'gold' | 'special';
  tbiNotice: string; // "TBI to confirm"
}

export interface EarnedBadge {
  id: string;
  name: string;
  nameHi: string;
  description: string;
  tier: 'bronze' | 'silver' | 'gold' | 'special';
  thresholdHours: number;
  earnedAt: string;
  tbiNotice: string;
}

export interface NextBadge {
  id: string;
  name: string;
  nameHi: string;
  description: string;
  tier: 'bronze' | 'silver' | 'gold' | 'special';
  thresholdHours: number;
  hoursRemaining: number;
  progressPercent: number;
  tbiNotice: string;
}

export interface UserImpactStats {
  userId: string;
  totalMinutes: number;
  totalHours: number;
  visitCount: number;
  distinctSeniorsHelped: number;
  monthsActive: number;
  firstVisitDate: string | null;
  lastVisitDate: string | null;
}

export interface VolunteerCertificate {
  volunteerId: string;
  volunteerName: string;
  hours: number;
  totalMinutes: number;
  period: string;
  unit: string;
  issueDate: string;
  certificateNumber: string;
  isEligible: boolean;
  minimumHoursRequired: number;
  thresholdNotice: string;
  isSample: boolean;
  sample: boolean;
  signatoryPlaceholder: string;
  disclaimer: string;
  requestId?: string;
  status?: CertificateRequestStatus;
  issuedMinutesSnapshot?: number;
}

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
  hoursAtRequest: number; // stored in minutes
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

export type VolunteerCertificateState =
  | 'not_eligible'
  | 'eligible'
  | 'requested'
  | 'approved'
  | 'rejected'
  | 'revoked';

export interface VolunteerCertificateStatusResponse {
  state: VolunteerCertificateState;
  reason?: string;
  progress?: {
    currentMinutes: number;
    requiredMinutes: number;
    isVerified: boolean;
  };
  request?: CertificateRequest;
  certificate?: VolunteerCertificate;
}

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

// ==========================================
// STAGE 14: LIVE VISITS & VOLUNTEER LOCATION
// ==========================================

export interface LiveLocation {
  visitId: string;
  volunteerId: string;
  lat: number; // rounded to 4 decimals
  lng: number; // rounded to 4 decimals
  updatedAt: string;
  source: 'simulated' | 'device';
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

export interface LiveVisitAdminSummary {
  visitId: string;
  requestId: string;
  unitId: string;
  volunteerId: string;
  volunteerName: string; // "First L."
  volunteerPhone: string;
  isVolunteerVerified: boolean;
  seniorId: string;
  seniorDisplayName: string; // "First L."
  seniorPhone: string;
  service: ServiceType;
  status: VisitStatus;
  startedRouteAt?: string;
  arrivedAt?: string;
  checkInAt?: string;
  approximateArea: string; // approximate area only e.g. "Bapu Nagar, Jaipur" - NEVER exact address
  destinationLat?: number; // rounded to 4 decimals
  destinationLng?: number; // rounded to 4 decimals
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



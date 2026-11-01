export type UserRole = 'senior' | 'family' | 'volunteer' | 'unit_admin' | 'trust_admin';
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
  roles?: UserRole[];
  activeRole?: UserRole;
  language: UserLanguage;
  pincode?: string;
  locality?: string;
  unitId: string;
  status: UserStatus;
  emergencyContacts: EmergencyContact[];
  consentShareVisitsWithFamily?: boolean;
  hasPin?: boolean;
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

export interface VerificationDocument {
  id: string;
  side: 'front' | 'back';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storedRef: string;
  fileData?: string;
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
  assistedNote?: string;
}

export interface PincodeDirectoryResult {
  pincode: string;
  localities: string[];
  unit: Unit;
  mockNotice?: string;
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
  code?: string;
  otpExpiresAt?: string;
  otpAttempts?: number;
  otpLocked?: boolean;
  exactAddress?: string;
  approximateArea?: string;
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

export interface WalletSummary {
  balanceHours: number;
  earnedHours: number;
  spentHours: number;
  entries: CreditEntry[];
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  type?: string;
  reason?: string;
}

export interface Donation {
  id: string;
  donorName: string;
  amount: number;
  method: 'upi' | 'card';
  receiptNo: string;
  createdAt: string;
}

// ==========================================
// STAGE 13: IMPACT, BADGES & CERTIFICATES
// ==========================================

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

export interface BadgeDefinition {
  id: string;
  name: string;
  nameHi: string;
  description: string;
  descriptionHi?: string;
  thresholdHours: number;
  thresholdVisits?: number;
  tier: 'bronze' | 'silver' | 'gold' | 'special';
  tbiNotice: string;
}

export interface EarnedBadge {
  id: string;
  name: string;
  nameHi: string;
  description: string;
  descriptionHi?: string;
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
  descriptionHi?: string;
  tier: 'bronze' | 'silver' | 'gold' | 'special';
  thresholdHours: number;
  hoursRemaining: number;
  progressPercent: number;
  tbiNotice: string;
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

export interface VolunteerCertificate {
  volunteerId: string;
  volunteerName: string;
  hours: number;
  totalMinutes: number;
  period: string;
  unit: string;
  issueDate: string;
  certificateNumber?: string;
  isEligible: boolean;
  minimumHoursRequired: number;
  thresholdNotice: string;
  isSample: boolean;
  sample: boolean;
  signatoryPlaceholder: string;
  disclaimer: string;
  status?: CertificateRequestStatus;
  issuedMinutesSnapshot?: number;
  requestId?: string;
}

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


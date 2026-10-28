export type UserRole = 'senior' | 'family' | 'volunteer' | 'unit_admin' | 'trust_admin';
export type UserStatus = 'pending' | 'active' | 'suspended';
export type BackgroundCheckStatus = 'not_started' | 'in_progress' | 'cleared' | 'flagged';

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
  language: 'en' | 'hi';
  unitId: string;
  status: UserStatus;
  joinedDate?: string;
  address?: string;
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

export type UserRole = 'senior' | 'family' | 'volunteer' | 'unit_admin' | 'trust_admin';
export type UserLanguage = 'en' | 'hi';
export type UserStatus = 'pending' | 'active' | 'suspended';

export interface EmergencyContact {
  name: string;
  phone: string;
  relation: string;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  language: UserLanguage;
  unitId: string;
  status: UserStatus;
  emergencyContacts: EmergencyContact[];
  consentShareVisitsWithFamily?: boolean;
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

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  read: boolean;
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

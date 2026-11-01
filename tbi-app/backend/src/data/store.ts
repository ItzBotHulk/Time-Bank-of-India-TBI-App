import {
  User,
  Unit,
  HelpRequest,
  Visit,
  CreditEntry,
  AppNotification,
  Donation,
  AdminSummary,
  VerificationRecord,
  DocumentAccessLog,
  ThankYouNote,
  CertificateRequest,
} from '../models/types';
import initialData from './mockData.json';

interface DatabaseSchema {
  units: Unit[];
  users: User[];
  requests: HelpRequest[];
  visits: Visit[];
  credits: CreditEntry[];
  notifications: AppNotification[];
  donations: Donation[];
  adminSummary: AdminSummary;
  verifications: VerificationRecord[];
  documentAccessLogs: DocumentAccessLog[];
  thankYouNotes: ThankYouNote[];
  certificateRequests: CertificateRequest[];
}

class InMemoryDataStore {
  private db: DatabaseSchema;
  private uploadedFiles: Map<string, { buffer?: Buffer; base64?: string; mimeType: string }> = new Map();

  constructor() {
    this.db = this.cloneInitial();
  }

  private cloneInitial(): DatabaseSchema {
    const data = JSON.parse(JSON.stringify(initialData)) as DatabaseSchema;
    if (!data.verifications) data.verifications = [];
    if (!data.documentAccessLogs) data.documentAccessLogs = [];
    if (!data.thankYouNotes) data.thankYouNotes = [];
    if (!data.certificateRequests) data.certificateRequests = [];
    return data;
  }

  public reset(): void {
    this.db = this.cloneInitial();
    this.uploadedFiles.clear();
  }

  // --- File Storage (In-memory ephemeral / temp storage for verification documents) ---
  public storeUploadedFile(ref: string, data: { buffer?: Buffer; base64?: string; mimeType: string }): void {
    this.uploadedFiles.set(ref, data);
  }

  public getUploadedFile(ref: string): { buffer?: Buffer; base64?: string; mimeType: string } | undefined {
    return this.uploadedFiles.get(ref);
  }

  // --- Users ---
  public getUsers(): User[] {
    return this.db.users;
  }

  public getUserById(id: string): User | undefined {
    return this.db.users.find((u) => u.id === id);
  }

  public updateUserStatus(id: string, status: User['status']): User | null {
    const user = this.getUserById(id);
    if (!user) return null;
    user.status = status;
    return user;
  }

  public updateUser(id: string, updates: Partial<User>): User | null {
    const user = this.getUserById(id);
    if (!user) return null;
    Object.assign(user, updates);
    return user;
  }

  public addUser(user: User): User {
    this.db.users.push(user);
    return user;
  }

  // --- Units ---
  public getUnits(): Unit[] {
    return this.db.units;
  }

  public getUnitById(id: string): Unit | undefined {
    return this.db.units.find((u) => u.id === id);
  }

  // --- Requests ---
  public getRequests(filters?: { status?: string; seniorId?: string; volunteerId?: string; unitId?: string; excludeAwaitingVerification?: boolean }): HelpRequest[] {
    return this.db.requests.filter((r) => {
      if (filters?.excludeAwaitingVerification && (r.status === 'awaiting_verification' || r.awaitingVerification)) return false;
      if (filters?.status && r.status !== filters.status) return false;
      if (filters?.seniorId && r.seniorId !== filters.seniorId) return false;
      if (filters?.volunteerId && r.volunteerId !== filters.volunteerId) return false;
      return true;
    });
  }

  public getRequestById(id: string): HelpRequest | undefined {
    return this.db.requests.find((r) => r.id === id);
  }

  public createRequest(request: HelpRequest): HelpRequest {
    this.db.requests.unshift(request);
    return request;
  }

  public updateRequest(id: string, updates: Partial<HelpRequest>): HelpRequest | null {
    const idx = this.db.requests.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    this.db.requests[idx] = { ...this.db.requests[idx], ...updates };
    return this.db.requests[idx];
  }

  // --- Visits ---
  public getVisits(filters?: { volunteerId?: string; seniorId?: string }): Visit[] {
    return this.db.visits.filter((v) => {
      if (filters?.volunteerId && v.volunteerId !== filters.volunteerId) return false;
      if (filters?.seniorId && v.seniorId !== filters.seniorId) return false;
      return true;
    });
  }

  public getVisitById(id: string): Visit | undefined {
    return this.db.visits.find((v) => v.id === id);
  }

  public getVisitByRequestId(requestId: string): Visit | undefined {
    return this.db.visits.find((v) => v.requestId === requestId);
  }

  public createVisit(visit: Visit): Visit {
    this.db.visits.unshift(visit);
    return visit;
  }

  public updateVisit(id: string, updates: Partial<Visit>): Visit | null {
    const idx = this.db.visits.findIndex((v) => v.id === id);
    if (idx === -1) return null;
    this.db.visits[idx] = { ...this.db.visits[idx], ...updates };
    return this.db.visits[idx];
  }

  // --- Credits Ledger ---
  public getCreditEntries(userId?: string): CreditEntry[] {
    if (!userId) return this.db.credits;
    return this.db.credits.filter((c) => c.userId === userId);
  }

  public addCreditEntry(entry: CreditEntry): CreditEntry {
    this.db.credits.unshift(entry);
    return entry;
  }

  public calculateUserBalance(userId: string): {
    balance: number;
    earned: number;
    spent: number;
  } {
    const userEntries = this.getCreditEntries(userId);
    let balance = 0;
    let earned = 0;
    let spent = 0;

    for (const e of userEntries) {
      balance += e.hours;
      if (e.hours > 0) {
        earned += e.hours;
      } else {
        spent += Math.abs(e.hours);
      }
    }

    return { balance, earned, spent };
  }

  // --- Notifications ---
  public getNotifications(userId: string): AppNotification[] {
    return this.db.notifications.filter((n) => n.userId === userId);
  }

  public markNotificationAsRead(id: string): AppNotification | null {
    const notif = this.db.notifications.find((n) => n.id === id);
    if (!notif) return null;
    notif.read = true;
    return notif;
  }

  public addNotification(notif: AppNotification): AppNotification {
    this.db.notifications.unshift(notif);
    return notif;
  }

  // --- Donations ---
  public getDonations(): Donation[] {
    return this.db.donations;
  }

  public createDonation(donation: Donation): Donation {
    this.db.donations.unshift(donation);
    return donation;
  }

  // --- Verifications ---
  public getVerifications(filters?: { status?: string; unitId?: string }): VerificationRecord[] {
    return this.db.verifications.filter((v) => {
      if (filters?.status && v.status !== filters.status) return false;
      if (filters?.unitId) {
        const user = this.getUserById(v.userId);
        if (!user || user.unitId !== filters.unitId) return false;
      }
      return true;
    });
  }

  public getVerificationById(id: string): VerificationRecord | undefined {
    return this.db.verifications.find((v) => v.id === id);
  }

  public getVerificationByUserId(userId: string): VerificationRecord | undefined {
    return this.db.verifications.find((v) => v.userId === userId);
  }

  public createVerification(record: VerificationRecord): VerificationRecord {
    this.db.verifications.unshift(record);
    return record;
  }

  public updateVerification(id: string, updates: Partial<VerificationRecord>): VerificationRecord | null {
    const idx = this.db.verifications.findIndex((v) => v.id === id);
    if (idx === -1) return null;
    this.db.verifications[idx] = { ...this.db.verifications[idx], ...updates };
    return this.db.verifications[idx];
  }

  // --- Document Access Logs ---
  public getDocumentAccessLogs(verificationId?: string): DocumentAccessLog[] {
    if (!verificationId) return this.db.documentAccessLogs;
    return this.db.documentAccessLogs.filter((l) => l.verificationId === verificationId);
  }

  public addDocumentAccessLog(log: DocumentAccessLog): DocumentAccessLog {
    this.db.documentAccessLogs.unshift(log);
    return log;
  }

  // --- Thank-You Notes ---
  public getThankYouNotes(filters?: { toVolunteerId?: string; fromSeniorId?: string; visitId?: string; includeHidden?: boolean }): ThankYouNote[] {
    return this.db.thankYouNotes.filter((n) => {
      if (!filters?.includeHidden && n.hiddenByVolunteer) return false;
      if (filters?.toVolunteerId && n.toVolunteerId !== filters.toVolunteerId) return false;
      if (filters?.fromSeniorId && n.fromSeniorId !== filters.fromSeniorId) return false;
      if (filters?.visitId && n.visitId !== filters.visitId) return false;
      return true;
    });
  }

  public getThankYouNoteById(id: string): ThankYouNote | undefined {
    return this.db.thankYouNotes.find((n) => n.id === id);
  }

  public addThankYouNote(note: ThankYouNote): ThankYouNote {
    this.db.thankYouNotes.unshift(note);
    return note;
  }

  public updateThankYouNote(id: string, updates: Partial<ThankYouNote>): ThankYouNote | null {
    const idx = this.db.thankYouNotes.findIndex((n) => n.id === id);
    if (idx === -1) return null;
    this.db.thankYouNotes[idx] = { ...this.db.thankYouNotes[idx], ...updates };
    return this.db.thankYouNotes[idx];
  }

  // --- Certificate Requests ---
  public getCertificateRequests(filter?: {
    status?: string;
    unitId?: string;
    search?: string;
  }): CertificateRequest[] {
    let list = [...this.db.certificateRequests];
    if (filter?.status) {
      list = list.filter((r) => r.status === filter.status);
    }
    if (filter?.unitId && filter.unitId !== 'all') {
      list = list.filter((r) => r.unitId === filter.unitId);
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase().trim();
      list = list.filter(
        (r) =>
          r.certificateNumber?.toLowerCase().includes(q) ||
          r.volunteerName?.toLowerCase().includes(q) ||
          r.volunteerId.toLowerCase().includes(q)
      );
    }
    return list;
  }

  public getCertificateRequestById(id: string): CertificateRequest | undefined {
    return this.db.certificateRequests.find((r) => r.id === id);
  }

  public getCertificateRequestsByVolunteer(volunteerId: string): CertificateRequest[] {
    return this.db.certificateRequests.filter((r) => r.volunteerId === volunteerId);
  }

  public getCertificateByNumber(certificateNumber: string): CertificateRequest | undefined {
    return this.db.certificateRequests.find(
      (r) => r.certificateNumber?.toLowerCase() === certificateNumber.toLowerCase()
    );
  }

  public addCertificateRequest(req: CertificateRequest): CertificateRequest {
    this.db.certificateRequests.unshift(req);
    return req;
  }

  public updateCertificateRequest(
    id: string,
    updates: Partial<CertificateRequest>
  ): CertificateRequest | null {
    const idx = this.db.certificateRequests.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    this.db.certificateRequests[idx] = {
      ...this.db.certificateRequests[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.db.certificateRequests[idx];
  }

  // --- Admin Summary ---
  public getAdminSummary(unitId?: string): AdminSummary {
    const totalRequests = this.db.requests.length;
    const openRequests = this.db.requests.filter((r) => r.status === 'pending').length;
    const matchedRequests = this.db.requests.filter((r) => r.status === 'matched').length;
    const completedVisits = this.db.visits.filter((v) => !!v.checkOutAt).length;

    // Sum all earned hours
    const totalHoursServed = this.db.credits
      .filter((c) => c.type === 'earned' && c.hours > 0)
      .reduce((acc, curr) => acc + curr.hours, 0);

    // Initial seed: 17 completed visits (Riya: 6, Amit: 4, Nisha: 5, Karan: 2)
    // Initial seed earned hours: 51 (18 + 12 + 15 + 6)
    const baseCompletedVisits = 17;
    const baseEarnedHours = 51;
    const newCompletedVisits = Math.max(0, completedVisits - baseCompletedVisits);
    const newHoursServed = Math.max(0, totalHoursServed - baseEarnedHours);

    return {
      unitId: unitId || 'unit-jaipur-1',
      unitName: 'Jaipur Unit',
      pendingApprovals: 12,
      openRequests,
      visitsThisMonth: 64 + newCompletedVisits,
      hoursServed: 138 + newHoursServed,
    };
  }
}

export const dataStore = new InMemoryDataStore();

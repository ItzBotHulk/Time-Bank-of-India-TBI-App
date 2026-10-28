import {
  User,
  Unit,
  HelpRequest,
  Visit,
  CreditEntry,
  AppNotification,
  Donation,
  AdminSummary,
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
}

class InMemoryDataStore {
  private db: DatabaseSchema;

  constructor() {
    this.db = this.cloneInitial();
  }

  private cloneInitial(): DatabaseSchema {
    return JSON.parse(JSON.stringify(initialData)) as DatabaseSchema;
  }

  public reset(): void {
    this.db = this.cloneInitial();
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
  public getRequests(filters?: { status?: string; seniorId?: string; volunteerId?: string; unitId?: string }): HelpRequest[] {
    return this.db.requests.filter((r) => {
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

    return {
      unitId: unitId || 'unit-jaipur-1',
      unitName: 'Jaipur Unit',
      pendingApprovals: 12,
      openRequests,
      visitsThisMonth: 64 + completedVisits,
      hoursServed: 138 + totalHoursServed,
    };
  }
}

export const dataStore = new InMemoryDataStore();

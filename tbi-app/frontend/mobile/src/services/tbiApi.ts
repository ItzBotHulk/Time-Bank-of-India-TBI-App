import { apiFetch, isMockModeActive } from './apiClient';
import { localMockStore } from './localMockStore';
import {
  WalletSummary,
  HelpRequest,
  Visit,
  CreditEntry,
  ServiceType,
  VerificationRecord,
  IdType,
  PincodeDirectoryResult,
  User,
  UserRole,
  EmergencyContact,
  UserImpactStats,
  EarnedBadge,
  NextBadge,
  VolunteerCertificate,
  VolunteerCertificateStatusResponse,
  CertificateRequest,
  ThankYouNote,
} from '../types';

export const tbiApi = {
  async sendOtp(phone: string): Promise<{ success: boolean; expiresInSeconds?: number }> {
    if (isMockModeActive()) {
      return { success: true, expiresInSeconds: 300 };
    }
    const res = await apiFetch<{ expiresInSeconds: number }>('/auth/otp', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });
    if (res.error) throw new Error(res.error);
    return { success: true, expiresInSeconds: res.data?.expiresInSeconds || 300 };
  },

  async verifyOtp(phone: string, otp: string): Promise<{ user: User; token: string }> {
    if (isMockModeActive()) {
      const user = localMockStore.getUserByPhone(phone) || {
        id: 'u-vol-1',
        name: 'Riya Sharma',
        phone,
        role: 'volunteer' as UserRole,
        roles: ['volunteer' as UserRole],
        activeRole: 'volunteer' as UserRole,
        language: 'en' as const,
        unitId: 'unit-jaipur-1',
        status: 'active' as const,
        emergencyContacts: [],
      };
      return { user, token: 'mock-token-user' };
    }
    const res = await apiFetch<{ user: User; token: string }>('/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ phone, otp }),
    });
    if (res.error) throw new Error(res.error);
    if (res.data) return res.data;
    const user = localMockStore.getUserByPhone(phone) || {
      id: 'u-vol-1',
      name: 'Riya Sharma',
      phone,
      role: 'volunteer' as UserRole,
      roles: ['volunteer' as UserRole],
      activeRole: 'volunteer' as UserRole,
      language: 'en' as const,
      unitId: 'unit-jaipur-1',
      status: 'active' as const,
      emergencyContacts: [],
    };
    return { user, token: 'mock-token-user' };
  },
  async getWallet(userId: string = 'u-vol-1'): Promise<WalletSummary> {
    if (isMockModeActive()) {
      return localMockStore.getWallet();
    }
    const res = await apiFetch<WalletSummary>(`/credits?userId=${userId}`, {
      headers: { 'x-mock-user-id': userId, 'x-mock-role': 'volunteer' },
    });
    if (res.data) return res.data;
    return localMockStore.getWallet();
  },

  async getRequests(filters?: { status?: string; seniorId?: string }): Promise<HelpRequest[]> {
    if (isMockModeActive()) {
      let list = localMockStore.getRequests();
      if (filters?.status) list = list.filter((r) => r.status === filters.status);
      if (filters?.seniorId) list = list.filter((r) => r.seniorId === filters.seniorId);
      return list;
    }

    const query = filters?.status ? `?status=${filters.status}` : '';
    const res = await apiFetch<HelpRequest[]>(`/requests${query}`);
    if (res.data) return res.data;
    return localMockStore.getRequests();
  },

  async createRequest(params: {
    seniorId: string;
    service: ServiceType;
    date: string;
    time: string;
    notes?: string;
    location?: string;
  }): Promise<HelpRequest> {
    if (isMockModeActive()) {
      const newReq: HelpRequest = {
        id: `req-local-${Date.now()}`,
        seniorId: params.seniorId,
        seniorName: 'Asha Devi',
        requestedBy: params.seniorId,
        service: params.service,
        date: params.date,
        time: params.time,
        notes: params.notes || '',
        location: params.location || 'Bapu Nagar, Jaipur',
        distanceKm: 1.2,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      return localMockStore.addRequest(newReq);
    }

    const res = await apiFetch<HelpRequest>('/requests', {
      method: 'POST',
      headers: { 'x-mock-user-id': params.seniorId, 'x-mock-role': 'senior' },
      body: JSON.stringify(params),
    });

    if (res.data) return res.data;
    return localMockStore.addRequest({
      id: `req-local-${Date.now()}`,
      seniorId: params.seniorId,
      seniorName: 'Asha Devi',
      requestedBy: params.seniorId,
      service: params.service,
      date: params.date,
      time: params.time,
      location: params.location || 'Jaipur',
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
  },

  async acceptRequest(requestId: string, volunteerId: string = 'u-vol-1'): Promise<HelpRequest | null> {
    if (isMockModeActive()) {
      return localMockStore.acceptRequest(requestId, volunteerId);
    }

    const res = await apiFetch<{ request: HelpRequest; visit: Visit }>(`/requests/${requestId}/accept`, {
      method: 'POST',
      headers: { 'x-mock-user-id': volunteerId, 'x-mock-role': 'volunteer' },
    });

    if (res.errorCode === 'VERIFICATION_REQUIRED') {
      const err: any = new Error(res.error || 'Volunteer verification is required to accept requests.');
      err.code = 'VERIFICATION_REQUIRED';
      throw err;
    }

    if (res.error) {
      const err: any = new Error(res.error);
      err.code = res.errorCode;
      throw err;
    }

    if (res.data?.request) return res.data.request;
    return localMockStore.acceptRequest(requestId, volunteerId);
  },

  async checkoutVisit(params: {
    visitId: string;
    notes?: string;
    rating?: number;
    durationMinutes?: number;
    userId?: string;
    role?: string;
  }): Promise<{ visit: Visit; creditEntry: CreditEntry; totalBalanceHours: number }> {
    const userRole = params.role || 'volunteer';
    if (userRole !== 'volunteer' && userRole !== 'unit_admin' && userRole !== 'trust_admin') {
      throw new Error('Only volunteers can check out and save hours.');
    }

    if (isMockModeActive()) {
      const localResult = localMockStore.completeVisit(params.visitId, params.durationMinutes || 60);
      return {
        visit: localResult.visit,
        creditEntry: localResult.creditEntry,
        totalBalanceHours: localResult.newBalance,
      };
    }

    const res = await apiFetch<{
      visit: Visit;
      creditEntry: CreditEntry;
      totalBalanceHours: number;
    }>(`/visits/${params.visitId}/checkout`, {
      method: 'POST',
      headers: { 'x-mock-user-id': params.userId || 'u-vol-1', 'x-mock-role': userRole },
      body: JSON.stringify(params),
    });

    if (res.data) return res.data;

    const fallback = localMockStore.completeVisit(params.visitId, params.durationMinutes || 60);
    return {
      visit: fallback.visit,
      creditEntry: fallback.creditEntry,
      totalBalanceHours: fallback.newBalance,
    };
  },

  async giftCredits(
    fromUserId: string,
    toUserId: string,
    hours: number,
    description?: string
  ): Promise<{ newBalance: number }> {
    if (isMockModeActive()) {
      const wallet = localMockStore.getWallet();
      wallet.balanceHours = Math.max(0, wallet.balanceHours - hours);
      wallet.spentHours += hours;
      wallet.entries.unshift({
        id: `cred-gift-${Date.now()}`,
        userId: fromUserId,
        hours: -hours,
        type: 'gift',
        description: description || `Gifted credits to Senior`,
        createdAt: new Date().toISOString(),
      });
      return { newBalance: wallet.balanceHours };
    }

    const res = await apiFetch<{ newBalance: number }>('/credits/gift', {
      method: 'POST',
      headers: { 'x-mock-user-id': fromUserId, 'x-mock-role': 'volunteer' },
      body: JSON.stringify({ toUserId, hours, description }),
    });

    if (res.data) return res.data;
    return { newBalance: localMockStore.getWallet().balanceHours };
  },

  async reportConcern(visitId: string, notes: string): Promise<Visit | null> {
    if (isMockModeActive()) {
      const visit = localMockStore.getActiveVisit();
      if (visit) {
        visit.concernReported = true;
        visit.concernNotes = notes;
      }
      return visit || null;
    }

    const res = await apiFetch<Visit>(`/visits/${visitId}/concern`, {
      method: 'POST',
      headers: { 'x-mock-user-id': 'u-vol-1', 'x-mock-role': 'volunteer' },
      body: JSON.stringify({ notes }),
    });

    return res.data || null;
  },

  async createDonation(params: {
    amount: number;
    method?: string;
    donorName?: string;
  }): Promise<{ id: string; amount: number; receiptNo: string; createdAt: string }> {
    if (isMockModeActive()) {
      const receiptNo = `TBI-80G-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      return {
        id: `don-mock-${Date.now()}`,
        amount: params.amount,
        receiptNo,
        createdAt: new Date().toISOString(),
      };
    }

    const res = await apiFetch<{
      id: string;
      amount: number;
      receiptNo: string;
      createdAt: string;
    }>('/donations', {
      method: 'POST',
      body: JSON.stringify(params),
    });

    return {
      id: `don-fallback-${Date.now()}`,
      amount: params.amount,
      receiptNo: `TBI-80G-${new Date().getFullYear()}-5521`,
      createdAt: new Date().toISOString(),
    };
  },

  async startRoute(visitId: string, volunteerId: string = 'u-vol-1'): Promise<Visit> {
    if (isMockModeActive()) {
      const { visitFlowService } = await import('./visitFlowService');
      return visitFlowService.startRoute(visitId);
    }

    const res = await apiFetch<Visit>(`/visits/${visitId}/start-route`, {
      method: 'POST',
      headers: { 'x-mock-user-id': volunteerId, 'x-mock-role': 'volunteer' },
    });

    if (res.data) return res.data;
    const { visitFlowService } = await import('./visitFlowService');
    return visitFlowService.startRoute(visitId);
  },

  async arriveVisit(visitId: string, volunteerId: string = 'u-vol-1'): Promise<Visit> {
    if (isMockModeActive()) {
      const { visitFlowService } = await import('./visitFlowService');
      return visitFlowService.arrive(visitId);
    }

    const res = await apiFetch<Visit>(`/visits/${visitId}/arrive`, {
      method: 'POST',
      headers: { 'x-mock-user-id': volunteerId, 'x-mock-role': 'volunteer' },
    });

    if (res.data) return res.data;
    const { visitFlowService } = await import('./visitFlowService');
    return visitFlowService.arrive(visitId);
  },

  async getVisitOtp(
    visitId: string,
    userId: string = 'u-sen-1',
    role: string = 'senior'
  ): Promise<{ visitId: string; otp: string; expiresAt: string; seniorId?: string; seniorName?: string }> {
    if (isMockModeActive()) {
      const { visitFlowService } = await import('./visitFlowService');
      const otpRes = await visitFlowService.generateOtp(visitId);
      return { visitId, otp: otpRes.otp, expiresAt: otpRes.expiresAt };
    }

    const res = await apiFetch<{
      visitId: string;
      otp: string;
      expiresAt: string;
      seniorId?: string;
      seniorName?: string;
    }>(`/visits/${visitId}/otp`, {
      headers: { 'x-mock-user-id': userId, 'x-mock-role': role },
    });

    if (res.data) return res.data;
    const { visitFlowService } = await import('./visitFlowService');
    const otpRes = await visitFlowService.generateOtp(visitId);
    return { visitId, otp: otpRes.otp, expiresAt: otpRes.expiresAt };
  },

  async verifyVisitOtp(
    visitId: string,
    otp: string,
    volunteerId: string = 'u-vol-1'
  ): Promise<{ success: boolean; visit: Visit }> {
    if (isMockModeActive()) {
      const { visitFlowService } = await import('./visitFlowService');
      return visitFlowService.verifyOtp(visitId, otp);
    }

    const res = await apiFetch<Visit>(`/visits/${visitId}/verify-otp`, {
      method: 'POST',
      headers: { 'x-mock-user-id': volunteerId, 'x-mock-role': 'volunteer' },
      body: JSON.stringify({ otp }),
    });

    if (res.data) {
      return { success: true, visit: res.data };
    }

    const { visitFlowService } = await import('./visitFlowService');
    return visitFlowService.verifyOtp(visitId, otp);
  },

  async cancelVisit(
    visitId: string,
    reason?: string,
    userId: string = 'u-vol-1',
    role: string = 'volunteer'
  ): Promise<Visit> {
    if (isMockModeActive()) {
      const { visitFlowService } = await import('./visitFlowService');
      return visitFlowService.cancel(visitId, reason);
    }

    const res = await apiFetch<Visit>(`/visits/${visitId}/cancel`, {
      method: 'POST',
      headers: { 'x-mock-user-id': userId, 'x-mock-role': role },
      body: JSON.stringify({ reason }),
    });

    if (res.data) return res.data;
    const { visitFlowService } = await import('./visitFlowService');
    return visitFlowService.cancel(visitId, reason);
  },

  async updateLiveLocation(
    visitId: string,
    lat: number,
    lng: number,
    source: 'simulated' | 'device' = 'simulated',
    volunteerId: string = 'u-vol-1'
  ): Promise<{ success: boolean; location?: any }> {
    if (isMockModeActive()) {
      return { success: true };
    }
    const res = await apiFetch<{ success: boolean; location?: any }>(`/visits/${visitId}/location`, {
      method: 'POST',
      headers: { 'x-mock-user-id': volunteerId, 'x-mock-role': 'volunteer' },
      body: JSON.stringify({ lat, lng, source }),
    });
    if (res.data) return res.data;
    return { success: true };
  },

  async getVerification(userId: string = 'u-vol-1'): Promise<VerificationRecord> {
    if (isMockModeActive()) {
      return localMockStore.getVerification(userId);
    }
    const res = await apiFetch<VerificationRecord>('/verification/me', {
      headers: { 'x-mock-user-id': userId },
    });
    if (res.data) return res.data;
    return localMockStore.getVerification(userId);
  },

  async startDigiLocker(userId: string = 'u-vol-1'): Promise<any> {
    if (isMockModeActive()) {
      return {
        simulated: true,
        disclaimer: 'Simulated DigiLocker environment for demo only. No actual DigiLocker or UIDAI connection.',
        consentPayload: {
          sharedFields: {
            name: 'Demo User',
            dob: '01/01/1960',
            idType: 'aadhaar',
            maskedId: 'XXXX-XXXX-1234',
          },
          purpose: 'Identity verification for Time Bank of India community membership',
          validity: 'Single-use authorization valid for 15 minutes',
          consentGrantedAt: new Date().toISOString(),
        },
      };
    }
    const res = await apiFetch<any>('/verification/digilocker/start', {
      method: 'POST',
      headers: { 'x-mock-user-id': userId },
    });
    return res.data;
  },

  async completeDigiLocker(
    userId: string = 'u-vol-1',
    idType: IdType = 'aadhaar',
    idLast4: string = '1234'
  ): Promise<VerificationRecord> {
    if (isMockModeActive()) {
      const rec: VerificationRecord = {
        id: `ver-local-${Date.now()}`,
        userId,
        status: 'verified',
        method: 'digilocker_demo',
        idType,
        idLast4,
        documents: [],
        submittedAt: new Date().toISOString(),
        decidedAt: new Date().toISOString(),
      };
      return localMockStore.setVerification(rec);
    }
    const res = await apiFetch<VerificationRecord>('/verification/digilocker/complete', {
      method: 'POST',
      headers: { 'x-mock-user-id': userId },
      body: JSON.stringify({ idType, idLast4 }),
    });
    if (res.data) return res.data;
    return localMockStore.getVerification(userId);
  },

  async submitManualVerification(
    userId: string,
    payload: {
      idType: IdType;
      idLast4: string;
      documents: Array<{
        side: 'front' | 'back';
        fileName: string;
        mimeType: string;
        sizeBytes: number;
        fileData?: string;
      }>;
    }
  ): Promise<VerificationRecord> {
    if (isMockModeActive()) {
      const rec: VerificationRecord = {
        id: `ver-local-${Date.now()}`,
        userId,
        status: 'in_review',
        method: 'manual_upload',
        idType: payload.idType,
        idLast4: payload.idLast4,
        documents: payload.documents.map((d, i) => ({
          id: `doc-${i}`,
          side: d.side,
          fileName: d.fileName,
          mimeType: d.mimeType,
          sizeBytes: d.sizeBytes,
          storedRef: `uploads/${d.fileName}`,
          fileData: d.fileData,
        })),
        submittedAt: new Date().toISOString(),
      };
      return localMockStore.setVerification(rec);
    }

    const res = await apiFetch<VerificationRecord>('/verification/submit', {
      method: 'POST',
      headers: { 'x-mock-user-id': userId },
      body: JSON.stringify(payload),
    });

    if (res.error) {
      const err: any = new Error(res.error);
      err.code = res.errorCode;
      throw err;
    }

    if (res.data) return res.data;
    return localMockStore.getVerification(userId);
  },

  async requestAssistedVerification(
    userId: string,
    payload: { preferredMode: 'phone_call' | 'in_person'; preferredTime: string; note?: string }
  ): Promise<VerificationRecord> {
    if (isMockModeActive()) {
      const rec: VerificationRecord = {
        id: `ver-assisted-${Date.now()}`,
        userId,
        status: 'in_review',
        method: 'assisted_by_admin',
        idType: 'other_govt_id',
        idLast4: '0000',
        documents: [],
        submittedAt: new Date().toISOString(),
        assistedNote: `${payload.preferredMode === 'phone_call' ? 'Phone call' : 'In-person'} preferred at ${payload.preferredTime}. ${payload.note || ''}`,
      };
      return localMockStore.setVerification(rec);
    }

    const res = await apiFetch<VerificationRecord>('/verification/submit', {
      method: 'POST',
      headers: { 'x-mock-user-id': userId },
      body: JSON.stringify({
        idType: 'other_govt_id',
        idLast4: '0000',
        documents: [
          {
            side: 'front',
            fileName: 'assisted_request.txt',
            mimeType: 'application/pdf',
            sizeBytes: 100,
            fileData: `Mode: ${payload.preferredMode}, Time: ${payload.preferredTime}, Note: ${payload.note || ''}`,
          },
        ],
      }),
    });

    if (res.data) return res.data;
    return localMockStore.getVerification(userId);
  },

  async lookupPincode(pincode: string): Promise<PincodeDirectoryResult> {
    if (isMockModeActive()) {
      return localMockStore.lookupPincode(pincode);
    }
    const res = await apiFetch<PincodeDirectoryResult>(`/geo/pincode/${pincode}`);
    if (res.data) return res.data;
    return localMockStore.lookupPincode(pincode);
  },

  async loginWithPin(phone: string, pin: string): Promise<{ user: User; token: string }> {
    if (isMockModeActive()) {
      return localMockStore.loginWithPin(phone, pin);
    }
    const res = await apiFetch<{ user: User; token: string }>('/auth/pin/login', {
      method: 'POST',
      body: JSON.stringify({ phone, pin }),
    });
    if (res.error) {
      const err: any = new Error(res.error);
      err.code = res.errorCode;
      err.details = (res as any).details;
      throw err;
    }
    if (res.data) return res.data;
    return localMockStore.loginWithPin(phone, pin);
  },

  async setPin(userId: string, pin: string): Promise<{ success: boolean; hasPin: boolean }> {
    if (isMockModeActive()) {
      return localMockStore.setPin(userId, pin);
    }
    const res = await apiFetch<{ hasPin: boolean }>('/auth/pin/set', {
      method: 'POST',
      headers: { 'x-mock-user-id': userId },
      body: JSON.stringify({ pin }),
    });
    if (res.error) {
      const err: any = new Error(res.error);
      err.code = res.errorCode;
      throw err;
    }
    return { success: true, hasPin: true };
  },

  async removePin(userId: string): Promise<{ success: boolean; hasPin: boolean }> {
    if (isMockModeActive()) {
      return localMockStore.removePin(userId);
    }
    const res = await apiFetch<{ hasPin: boolean }>('/auth/pin', {
      method: 'DELETE',
      headers: { 'x-mock-user-id': userId },
    });
    if (res.error) {
      const err: any = new Error(res.error);
      err.code = res.errorCode;
      throw err;
    }
    return { success: true, hasPin: false };
  },

  async switchActiveRole(userId: string, activeRole: UserRole): Promise<User> {
    if (isMockModeActive()) {
      return localMockStore.switchActiveRole(userId, activeRole);
    }
    const res = await apiFetch<User>('/me/active-role', {
      method: 'POST',
      headers: { 'x-mock-user-id': userId },
      body: JSON.stringify({ activeRole }),
    });
    if (res.error) {
      const err: any = new Error(res.error);
      err.code = res.errorCode;
      throw err;
    }
    if (res.data) return res.data;
    return localMockStore.switchActiveRole(userId, activeRole);
  },

  async addRole(userId: string, role: UserRole): Promise<User> {
    if (isMockModeActive()) {
      return localMockStore.addRole(userId, role);
    }
    const res = await apiFetch<User>('/me/roles', {
      method: 'POST',
      headers: { 'x-mock-user-id': userId },
      body: JSON.stringify({ role }),
    });
    if (res.error) {
      const err: any = new Error(res.error);
      err.code = res.errorCode;
      throw err;
    }
    if (res.data) return res.data;
    return localMockStore.addRole(userId, role);
  },

  async removeRole(userId: string, role: UserRole): Promise<User> {
    if (isMockModeActive()) {
      return localMockStore.removeRole(userId, role);
    }
    const res = await apiFetch<User>('/me/roles', {
      method: 'DELETE',
      headers: { 'x-mock-user-id': userId },
      body: JSON.stringify({ role }),
    });
    if (res.error) {
      const err: any = new Error(res.error);
      err.code = res.errorCode;
      throw err;
    }
    if (res.data) return res.data;
    return localMockStore.removeRole(userId, role);
  },

  async getTrustedCircle(userId: string): Promise<{ contacts: EmergencyContact[]; count: number; maxLimit: number }> {
    if (isMockModeActive()) {
      return localMockStore.getTrustedCircle(userId);
    }
    const res = await apiFetch<{ contacts: EmergencyContact[]; count: number; maxLimit: number }>('/me/circle', {
      method: 'GET',
      headers: { 'x-mock-user-id': userId },
    });
    if (res.error) {
      const err: any = new Error(res.error);
      err.code = res.errorCode;
      throw err;
    }
    if (res.data) return res.data;
    return localMockStore.getTrustedCircle(userId);
  },

  async addTrustedContact(
    userId: string,
    data: {
      name: string;
      phone: string;
      relation: string;
      receiveSosAlerts?: boolean;
      seeVisitStatus?: boolean;
      inviteStatus?: 'pending' | 'accepted';
    }
  ): Promise<{ contact: EmergencyContact; contacts: EmergencyContact[]; count: number; maxLimit: number }> {
    if (isMockModeActive()) {
      return localMockStore.addTrustedContact(userId, data);
    }
    const res = await apiFetch<{ contact: EmergencyContact; contacts: EmergencyContact[]; count: number; maxLimit: number }>(
      '/me/circle',
      {
        method: 'POST',
        headers: { 'x-mock-user-id': userId },
        body: JSON.stringify(data),
      }
    );
    if (res.error) {
      const err: any = new Error(res.error);
      err.code = res.errorCode;
      throw err;
    }
    if (res.data) return res.data;
    return localMockStore.addTrustedContact(userId, data);
  },

  async updateTrustedContact(
    userId: string,
    contactId: string,
    updates: {
      receiveSosAlerts?: boolean;
      seeVisitStatus?: boolean;
      inviteStatus?: 'pending' | 'accepted';
      name?: string;
      relation?: string;
    }
  ): Promise<{ contact: EmergencyContact; contacts: EmergencyContact[] }> {
    if (isMockModeActive()) {
      return localMockStore.updateTrustedContact(userId, contactId, updates);
    }
    const res = await apiFetch<{ contact: EmergencyContact; contacts: EmergencyContact[] }>(`/me/circle/${contactId}`, {
      method: 'PATCH',
      headers: { 'x-mock-user-id': userId },
      body: JSON.stringify(updates),
    });
    if (res.error) {
      const err: any = new Error(res.error);
      err.code = res.errorCode;
      throw err;
    }
    if (res.data) return res.data;
    return localMockStore.updateTrustedContact(userId, contactId, updates);
  },

  async removeTrustedContact(
    userId: string,
    contactId: string
  ): Promise<{ success: boolean; contacts: EmergencyContact[]; count: number }> {
    if (isMockModeActive()) {
      return localMockStore.removeTrustedContact(userId, contactId);
    }
    const res = await apiFetch<{ success: boolean; contacts: EmergencyContact[]; count: number }>(`/me/circle/${contactId}`, {
      method: 'DELETE',
      headers: { 'x-mock-user-id': userId },
    });
    if (res.error) {
      const err: any = new Error(res.error);
      err.code = res.errorCode;
      throw err;
    }
    if (res.data) return res.data;
    return localMockStore.removeTrustedContact(userId, contactId);
  },

  async updateConsent(userId: string, consent: boolean): Promise<boolean> {
    if (isMockModeActive()) {
      return localMockStore.updateConsent(userId, consent);
    }
    const res = await apiFetch<{ success: boolean; consentShareVisitsWithFamily: boolean }>('/me/consent', {
      method: 'PATCH',
      headers: { 'x-mock-user-id': userId },
      body: JSON.stringify({ consentShareVisitsWithFamily: consent }),
    });
    if (res.error) {
      const err: any = new Error(res.error);
      err.code = res.errorCode;
      throw err;
    }
    return consent;
  },

  // --- STAGE 13: IMPACT, BADGES & CERTIFICATES ---
  async getImpact(userId: string): Promise<UserImpactStats> {
    if (isMockModeActive()) {
      return localMockStore.getImpactStats(userId);
    }
    const res = await apiFetch<{ success: boolean; stats: UserImpactStats }>('/me/impact', {
      method: 'GET',
      headers: { 'x-mock-user-id': userId },
    });
    if (res.data?.stats) return res.data.stats;
    return localMockStore.getImpactStats(userId);
  },

  async getBadges(userId: string): Promise<{ earned: EarnedBadge[]; next: NextBadge | null }> {
    if (isMockModeActive()) {
      return localMockStore.getBadges(userId);
    }
    const res = await apiFetch<{ success: boolean; earned: EarnedBadge[]; next: NextBadge | null }>('/me/badges', {
      method: 'GET',
      headers: { 'x-mock-user-id': userId },
    });
    if (res.data?.earned) return { earned: res.data.earned, next: res.data.next };
    return localMockStore.getBadges(userId);
  },

  async getCertificate(userId: string): Promise<VolunteerCertificate> {
    if (isMockModeActive()) {
      return localMockStore.getCertificate(userId);
    }
    const res = await apiFetch<{ success: boolean; certificate: VolunteerCertificate }>('/me/certificate', {
      method: 'GET',
      headers: { 'x-mock-user-id': userId },
    });
    if (res.data?.certificate) return res.data.certificate;
    return localMockStore.getCertificate(userId);
  },

  async getCertificateStatus(userId: string): Promise<VolunteerCertificateStatusResponse> {
    if (isMockModeActive()) {
      return localMockStore.getCertificateStatus(userId);
    }
    const res = await apiFetch<VolunteerCertificateStatusResponse>('/me/certificate', {
      method: 'GET',
      headers: { 'x-mock-user-id': userId },
    });
    if (res.data?.state) return res.data;
    return localMockStore.getCertificateStatus(userId);
  },

  async requestCertificate(userId: string): Promise<CertificateRequest> {
    if (isMockModeActive()) {
      return localMockStore.createCertificateRequest(userId);
    }
    const res = await apiFetch<{ success: boolean; request: CertificateRequest }>('/me/certificate/request', {
      method: 'POST',
      headers: { 'x-mock-user-id': userId },
    });
    if (res.data?.request) return res.data.request;
    return localMockStore.createCertificateRequest(userId);
  },

  // --- STAGE 13-3: THANK-YOU NOTES ---
  async sendThankYouNote(params: {
    visitId: string;
    senderUserId: string;
    text: string;
    presetKey?: string;
  }): Promise<ThankYouNote> {
    if (isMockModeActive()) {
      return localMockStore.addThankYouNote(params);
    }
    const res = await apiFetch<{ success: boolean; note: ThankYouNote }>(`/visits/${params.visitId}/thank-you`, {
      method: 'POST',
      headers: { 'x-mock-user-id': params.senderUserId },
      body: JSON.stringify({
        text: params.text,
        presetKey: params.presetKey,
      }),
    });
    if (res.error) throw new Error(res.error);
    if (res.data?.note) return res.data.note;
    return localMockStore.addThankYouNote(params);
  },

  async getThankYouNotes(userId: string): Promise<ThankYouNote[]> {
    if (isMockModeActive()) {
      return localMockStore.getThankYouNotes({ toVolunteerId: userId });
    }
    const res = await apiFetch<{ success: boolean; notes: ThankYouNote[] }>('/me/thank-you', {
      method: 'GET',
      headers: { 'x-mock-user-id': userId },
    });
    if (res.data?.notes) return res.data.notes;
    return localMockStore.getThankYouNotes({ toVolunteerId: userId });
  },

  async hideThankYouNote(noteId: string, userId: string): Promise<ThankYouNote> {
    if (isMockModeActive()) {
      return localMockStore.hideThankYouNote(noteId, userId, true);
    }
    const res = await apiFetch<{ success: boolean; note: ThankYouNote }>(`/thank-you/${noteId}/hide`, {
      method: 'PATCH',
      headers: { 'x-mock-user-id': userId },
    });
    if (res.error) throw new Error(res.error);
    if (res.data?.note) return res.data.note;
    return localMockStore.hideThankYouNote(noteId, userId, true);
  },

  hasThankYouNoteForVisit(visitId: string): boolean {
    return localMockStore.hasThankYouNoteForVisit(visitId);
  },
};

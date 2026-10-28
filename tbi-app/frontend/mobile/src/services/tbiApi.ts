import { apiFetch, isMockModeActive } from './apiClient';
import { localMockStore } from './localMockStore';
import {
  WalletSummary,
  HelpRequest,
  Visit,
  CreditEntry,
  ServiceType,
} from '../types';

export const tbiApi = {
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
};

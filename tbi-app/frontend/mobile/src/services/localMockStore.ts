/**
 * Strict Local Mock Store for Offline / Demo Failure Protection.
 *
 * Guaranteed NEVER to mix with backend state:
 * - When dataSource is 'local_mock', the app interacts ONLY with this store.
 * - When dataSource is 'backend', the app interacts ONLY with the Express API.
 */

import { HelpRequest, Visit, CreditEntry, WalletSummary, AppNotification, Donation } from '../types';

interface LocalMockState {
  wallet: WalletSummary;
  requests: HelpRequest[];
  visits: Visit[];
  notifications: AppNotification[];
  donations: Donation[];
}

const INITIAL_MOCK_STATE: LocalMockState = {
  wallet: {
    balanceHours: 12,
    earnedHours: 18,
    spentHours: 6,
    entries: [
      {
        id: 'cred-mock-1',
        userId: 'u-vol-1',
        hours: 2,
        type: 'earned',
        description: 'Company visit · Asha Devi',
        createdAt: '2026-10-12T18:00:00.000Z',
      },
      {
        id: 'cred-mock-2',
        userId: 'u-vol-1',
        hours: 3,
        type: 'earned',
        description: 'Hospital visit · R. Kumar',
        createdAt: '2026-10-08T12:30:00.000Z',
      },
      {
        id: 'cred-mock-3',
        userId: 'u-vol-1',
        hours: -1,
        type: 'spent',
        description: 'Help for my mother · Request Call',
        createdAt: '2026-10-02T11:00:00.000Z',
      },
    ],
  },
  requests: [
    {
      id: 'req-mock-1',
      seniorId: 'u-sen-1',
      seniorName: 'Asha Devi',
      requestedBy: 'u-sen-1',
      service: 'company',
      date: 'Sat, 4:00 PM',
      time: '4:00 PM',
      notes: 'Spend time chatting and reading poetry.',
      location: 'Bapu Nagar, Jaipur',
      approximateArea: 'Bapu Nagar, Jaipur',
      exactAddress: '14-B, Doctors Colony, Bapu Nagar, Jaipur',
      distanceKm: 1.2,
      status: 'matched',
      volunteerId: 'u-vol-1',
      volunteerName: 'Riya Sharma',
      createdAt: '2026-10-25T10:00:00.000Z',
    },
    {
      id: 'req-mock-2',
      seniorId: 'u-sen-2',
      seniorName: 'R. Kumar',
      requestedBy: 'u-sen-2',
      service: 'hospital_visit',
      date: 'Tomorrow, 10 AM',
      time: '10:00 AM',
      notes: 'Accompaniment to SMS Hospital.',
      location: 'SMS Hospital, Jaipur',
      approximateArea: 'SMS Hospital, Jaipur',
      exactAddress: 'Room 204, OPD Block, SMS Hospital, JLN Marg, Jaipur',
      distanceKm: 2.0,
      status: 'pending',
      createdAt: '2026-10-26T08:30:00.000Z',
    },
    {
      id: 'req-mock-3',
      seniorId: 'u-sen-3',
      seniorName: 'M. Sharma',
      requestedBy: 'u-sen-3',
      service: 'tech_help',
      date: 'Sun, 11 AM',
      time: '11:00 AM',
      notes: 'Help with smartphone messaging.',
      location: 'Malviya Nagar',
      approximateArea: 'Malviya Nagar, Jaipur',
      exactAddress: 'Plot 42, Sector 3, Malviya Nagar, Jaipur',
      distanceKm: 1.0,
      status: 'pending',
      createdAt: '2026-10-26T09:00:00.000Z',
    },
  ],
  visits: [
    {
      id: 'vis-mock-1',
      requestId: 'req-mock-1',
      volunteerId: 'u-vol-1',
      seniorId: 'u-sen-1',
      seniorName: 'Asha Devi',
      service: 'company',
      status: 'arrived',
      exactAddress: '14-B, Doctors Colony, Bapu Nagar, Jaipur',
      approximateArea: 'Bapu Nagar, Jaipur',
      checkInAt: '2026-10-27T10:32:00.000Z',
      durationMinutes: 84, // 01:24:10
      notes: 'Checked in at 4:02 PM',
      checkInCode: '4817',
      visitCode: 'TBI-4821',
    },
  ],
  notifications: [
    {
      id: 'notif-mock-1',
      userId: 'u-vol-1',
      title: 'Upcoming Visit Reminder',
      body: 'Visit with Asha Devi scheduled for Sat, 4:00 PM.',
      read: false,
      createdAt: '2026-10-26T12:00:00.000Z',
    },
  ],
  donations: [],
};

class LocalMockStore {
  private state: LocalMockState;

  constructor() {
    this.state = JSON.parse(JSON.stringify(INITIAL_MOCK_STATE));
  }

  public getWallet(): WalletSummary {
    return this.state.wallet;
  }

  public getRequests(): HelpRequest[] {
    return this.state.requests;
  }

  public getActiveVisit(): Visit | undefined {
    return this.state.visits[0];
  }

  public getVisit(visitId: string): Visit | undefined {
    return this.state.visits.find((v) => v.id === visitId);
  }

  public addRequest(req: HelpRequest): HelpRequest {
    this.state.requests.unshift(req);
    return req;
  }

  public acceptRequest(requestId: string, volunteerId: string): HelpRequest | null {
    const req = this.state.requests.find((r) => r.id === requestId);
    if (!req) return null;
    req.status = 'matched';
    req.volunteerId = volunteerId;

    // Attach exact address to corresponding visit so map screen can display it
    let visit = this.state.visits.find((v) => v.requestId === requestId);
    if (!visit) {
      visit = {
        id: `vis-${Date.now()}`,
        requestId,
        volunteerId,
        seniorId: req.seniorId,
        seniorName: req.seniorName,
        service: req.service,
        status: 'accepted',
        durationMinutes: 0,
        exactAddress: req.exactAddress || req.location,
        approximateArea: req.approximateArea || req.location,
      };
      this.state.visits.unshift(visit);
    } else {
      visit.status = 'accepted';
      visit.volunteerId = volunteerId;
      visit.exactAddress = req.exactAddress || visit.exactAddress;
      visit.approximateArea = req.approximateArea || visit.approximateArea;
    }

    return req;
  }

  public completeVisit(visitId: string, durationMinutes: number = 60): {
    visit: Visit;
    creditEntry: CreditEntry;
    newBalance: number;
  } {
    const hours = Math.max(1, Math.round(durationMinutes / 60));
    const pad = (n: number) => n.toString().padStart(2, '0');
    const hrs = Math.floor(durationMinutes / 60);
    const mins = durationMinutes % 60;
    const durationFormatted = `+${hrs}h ${pad(mins)}m`;

    const entry: CreditEntry = {
      id: `cred-mock-${Date.now()}`,
      userId: 'u-vol-1',
      hours,
      minutes: durationMinutes,
      durationDisplay: durationFormatted,
      type: 'earned',
      visitId,
      description: `Company visit · Asha Devi · ${durationFormatted}`,
      createdAt: new Date().toISOString(),
    };

    this.state.wallet.balanceHours += hours;
    this.state.wallet.earnedHours += hours;
    this.state.wallet.entries.unshift(entry);

    const visit = this.state.visits.find((v) => v.id === visitId) || this.state.visits[0];
    visit.status = 'completed';
    visit.checkOutAt = new Date().toISOString();

    return {
      visit,
      creditEntry: entry,
      newBalance: this.state.wallet.balanceHours,
    };
  }

  public cancelVisit(visitId: string, reason?: string): Visit {
    const visit = this.state.visits.find((v) => v.id === visitId) || this.state.visits[0];
    if (visit) {
      visit.status = 'cancelled';
      visit.cancelledAt = new Date().toISOString();
      visit.cancelReason = reason || 'Volunteer unable to attend';

      // Restore request to pending
      if (visit.requestId) {
        const req = this.state.requests.find((r) => r.id === visit.requestId);
        if (req) {
          req.status = 'pending';
          req.volunteerId = undefined;
          req.volunteerName = undefined;
        }
      }

      // Send mock notification to the senior
      this.state.notifications.unshift({
        id: `notif-cancel-${Date.now()}`,
        userId: visit.seniorId || 'u-sen-1',
        title: 'Volunteer Rescheduled',
        body: 'Volunteer could not make it. Your request is back on the community board.',
        read: false,
        createdAt: new Date().toISOString(),
      });
    }
    return visit;
  }
}

export const localMockStore = new LocalMockStore();

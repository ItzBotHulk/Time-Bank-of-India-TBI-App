/**
 * Strict Local Mock Store for Offline / Demo Failure Protection.
 *
 * Guaranteed NEVER to mix with backend state:
 * - When dataSource is 'local_mock', the app interacts ONLY with this store.
 * - When dataSource is 'backend', the app interacts ONLY with the Express API.
 */

import {
  HelpRequest,
  Visit,
  CreditEntry,
  WalletSummary,
  AppNotification,
  Donation,
  VerificationRecord,
  PincodeDirectoryResult,
  User,
  UserRole,
  EmergencyContact,
  UserImpactStats,
  EarnedBadge,
  NextBadge,
  VolunteerCertificate,
  ThankYouNote,
  CertificateRequest,
  VolunteerCertificateStatusResponse,
} from '../types';

interface LocalMockState {
  wallet: WalletSummary;
  requests: HelpRequest[];
  visits: Visit[];
  notifications: AppNotification[];
  donations: Donation[];
  verifications: Record<string, VerificationRecord>;
  users: Record<string, User>;
  pins: Record<string, string>; // userId -> 4-digit PIN
  pinFailedAttempts: Record<string, number>;
  pinLockedUntil: Record<string, number>;
  thankYouNotes: ThankYouNote[];
}

const INITIAL_MOCK_STATE: LocalMockState = {
  users: {
    'u-vol-1': {
      id: 'u-vol-1',
      name: 'Riya Sharma',
      phone: '+91 98765 43210',
      role: 'volunteer',
      roles: ['volunteer'],
      activeRole: 'volunteer',
      language: 'en',
      unitId: 'unit-jaipur-1',
      status: 'active',
      hasPin: false,
      emergencyContacts: [{ name: 'Sanjay Sharma', phone: '+91 98765 00001', relation: 'Father' }],
    },
    'u-vol-new': {
      id: 'u-vol-new',
      name: 'Kavita Sharma',
      phone: '+91 98765 43299',
      role: 'volunteer',
      roles: ['volunteer'],
      activeRole: 'volunteer',
      language: 'en',
      unitId: 'unit-jaipur-1',
      status: 'active',
      hasPin: false,
      emergencyContacts: [],
    },
    'u-vol-2': {
      id: 'u-vol-2',
      name: 'Amit Patel',
      phone: '+91 98765 43211',
      role: 'volunteer',
      roles: ['volunteer'],
      activeRole: 'volunteer',
      language: 'hi',
      unitId: 'unit-jaipur-1',
      status: 'active',
      hasPin: false,
      emergencyContacts: [],
    },
    'u-vol-nisha': {
      id: 'u-vol-nisha',
      name: 'Nisha Patel',
      phone: '+91 98765 43299',
      role: 'volunteer',
      roles: ['volunteer'],
      activeRole: 'volunteer',
      language: 'hi',
      unitId: 'unit-jaipur-1',
      status: 'active',
      hasPin: false,
      emergencyContacts: [],
    },
    'u-vol-karan': {
      id: 'u-vol-karan',
      name: 'Karan Mehra',
      phone: '+91 98765 43288',
      role: 'volunteer',
      roles: ['volunteer'],
      activeRole: 'volunteer',
      language: 'en',
      unitId: 'unit-jaipur-1',
      status: 'active',
      hasPin: false,
      emergencyContacts: [],
    },
    'u-sen-1': {
      id: 'u-sen-1',
      name: 'Asha Devi',
      phone: '+91 98222 33445',
      role: 'senior',
      roles: ['senior'],
      activeRole: 'senior',
      language: 'hi',
      unitId: 'unit-jaipur-1',
      status: 'active',
      hasPin: false,
      emergencyContacts: [{ name: 'Vikram Devi', phone: '+91 98111 22334', relation: 'Son' }],
    },
    'u-fam-1': {
      id: 'u-fam-1',
      name: 'Vikram Devi',
      phone: '+91 98111 22334',
      role: 'family',
      roles: ['family'],
      activeRole: 'family',
      language: 'en',
      unitId: 'unit-jaipur-1',
      status: 'active',
      hasPin: false,
      emergencyContacts: [{ name: 'Asha Devi', phone: '+91 98222 33445', relation: 'Mother' }],
    },
    'u-dual-1': {
      id: 'u-dual-1',
      name: 'Kailash Chand',
      phone: '+91 98333 44556',
      role: 'senior',
      roles: ['senior', 'volunteer'],
      activeRole: 'senior',
      language: 'hi',
      unitId: 'unit-jaipur-1',
      status: 'active',
      hasPin: true,
      emergencyContacts: [{ name: 'Mohit Chand', phone: '+91 98333 00002', relation: 'Son' }],
    },
  },
  pins: {
    'u-dual-1': '1234',
  },
  pinFailedAttempts: {},
  pinLockedUntil: {},
  verifications: {
    'u-vol-1': {
      id: 'ver-local-riya',
      userId: 'u-vol-1',
      status: 'verified',
      method: 'digilocker_demo',
      idType: 'aadhaar',
      idLast4: '1234',
      documents: [],
      submittedAt: '2026-10-01T10:00:00.000Z',
      decidedAt: '2026-10-01T10:00:05.000Z',
    },
    'u-vol-ravi': {
      id: 'ver-local-ravi',
      userId: 'u-vol-ravi',
      status: 'needs_resubmission',
      method: 'manual_upload',
      idType: 'voter_id',
      idLast4: '7890',
      documents: [],
      submittedAt: '2026-10-30T14:15:00.000Z',
      decidedAt: '2026-10-30T17:00:00.000Z',
      decisionReason: 'ID photo is blurry, please upload a clearer copy',
    },
    'u-sen-meena': {
      id: 'ver-local-meena',
      userId: 'u-sen-meena',
      status: 'in_review',
      method: 'manual_upload',
      idType: 'aadhaar',
      idLast4: '4321',
      documents: [],
      submittedAt: '2026-10-31T09:30:00.000Z',
    },
    'u-sen-1': {
      id: 'ver-local-asha',
      userId: 'u-sen-1',
      status: 'verified',
      method: 'digilocker_demo',
      idType: 'aadhaar',
      idLast4: '5678',
      documents: [],
      submittedAt: '2026-10-01T09:00:00.000Z',
    },
    'u-dual-1': {
      id: 'ver-local-kailash',
      userId: 'u-dual-1',
      status: 'verified',
      method: 'assisted_by_admin',
      idType: 'driving_licence',
      idLast4: '9012',
      documents: [],
      submittedAt: '2026-10-15T11:00:00.000Z',
      assistedNote: 'Verified at Jaipur Unit Centre',
    },
  },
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
      status: 'accepted',
      exactAddress: '14-B, Doctors Colony, Bapu Nagar, Jaipur',
      approximateArea: 'Bapu Nagar, Jaipur',
      durationMinutes: 0,
      notes: 'Scheduled for 4:00 PM',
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
  thankYouNotes: [
    {
      id: 'ty-1',
      visitId: 'vis-4',
      fromSeniorId: 'u-sen-1',
      fromSeniorName: 'Meena Patel',
      toVolunteerId: 'u-vol-1',
      text: 'Thank you so much Riya for your patience and kindness during our walk!',
      presetKey: 'preset_kindness',
      createdAt: '2026-09-12T11:00:00.000Z',
      hiddenByVolunteer: false,
    },
    {
      id: 'ty-2',
      visitId: 'vis-5',
      fromSeniorId: 'u-sen-2',
      fromSeniorName: 'Ramesh Gupta',
      toVolunteerId: 'u-vol-1',
      text: 'Riya helped me get my medicine on time. Very polite and caring girl.',
      presetKey: 'preset_peace',
      createdAt: '2026-09-28T16:30:00.000Z',
      hiddenByVolunteer: false,
    },
  ],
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
    const ver = this.getVerification(volunteerId);
    if (!ver || ver.status !== 'verified') {
      const err: any = new Error('Volunteer verification is required to accept requests.');
      err.code = 'VERIFICATION_REQUIRED';
      throw err;
    }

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

  public getVerification(userId: string): VerificationRecord {
    const existing = this.state.verifications[userId];
    if (existing) return existing;
    return {
      id: `ver-mock-${userId}`,
      userId,
      status: 'not_started',
      method: 'manual_upload',
      idType: 'aadhaar',
      idLast4: '0000',
      documents: [],
      submittedAt: new Date().toISOString(),
    };
  }

  public setVerification(record: VerificationRecord): VerificationRecord {
    this.state.verifications[record.userId] = record;
    return record;
  }

  public lookupPincode(pincode: string): PincodeDirectoryResult {
    const mockDir: Record<string, { localities: string[]; unitId: string; unitName: string }> = {
      '302004': { localities: ['Adarsh Nagar', 'Tilak Nagar', 'Raja Park'], unitId: 'unit-jaipur-1', unitName: 'Jaipur Central Unit' },
      '302015': { localities: ['Bapu Nagar', 'Tonk Phatak', 'Gandhi Nagar'], unitId: 'unit-jaipur-1', unitName: 'Jaipur Central Unit' },
      '302017': { localities: ['Malviya Nagar', 'Jagatpura'], unitId: 'unit-jaipur-1', unitName: 'Jaipur Central Unit' },
      '302021': { localities: ['Vaishali Nagar', 'Chitrakoot', 'Hanuman Nagar'], unitId: 'unit-jaipur-1', unitName: 'Jaipur Central Unit' },
      '110017': { localities: ['Malviya Nagar', 'Saket', 'Hauz Khas'], unitId: 'unit-delhi-1', unitName: 'Delhi South Unit' },
    };

    const entry = mockDir[pincode];
    if (entry) {
      return {
        pincode,
        localities: entry.localities,
        unit: {
          id: entry.unitId,
          name: entry.unitName,
          city: entry.unitId.includes('delhi') ? 'New Delhi' : 'Jaipur',
          state: entry.unitId.includes('delhi') ? 'Delhi' : 'Rajasthan',
        },
        mockNotice: 'Mock sample directory data',
      };
    }

    const isDelhi = pincode.startsWith('11');
    return {
      pincode,
      localities: ['Central Sector', 'East Colony', 'West Extension'],
      unit: {
        id: isDelhi ? 'unit-delhi-1' : 'unit-jaipur-1',
        name: isDelhi ? 'Delhi South Unit' : 'Jaipur Central Unit',
        city: isDelhi ? 'New Delhi' : 'Jaipur',
        state: isDelhi ? 'Delhi' : 'Rajasthan',
      },
      mockNotice: 'Mock sample directory data',
    };
  }

  public getUserByPhone(phone: string): User | null {
    const clean = phone.replace(/\s+/g, '');
    for (const u of Object.values(this.state.users)) {
      if (u.phone.replace(/\s+/g, '') === clean) {
        return { ...u };
      }
    }
    return null;
  }

  public getUserById(userId: string): User | null {
    const u = this.state.users[userId];
    return u ? { ...u } : null;
  }

  public saveUser(user: User): User {
    this.state.users[user.id] = { ...user };
    return { ...this.state.users[user.id] };
  }

  public loginWithPin(phone: string, pin: string): { user: User; token: string } {
    const user = this.getUserByPhone(phone);
    if (!user) {
      const err: any = new Error('Incorrect PIN or phone number not found');
      err.code = 'INVALID_CREDENTIALS';
      throw err;
    }

    const lockedUntil = this.state.pinLockedUntil[user.id];
    if (lockedUntil && lockedUntil > Date.now()) {
      const remainingSeconds = Math.ceil((lockedUntil - Date.now()) / 1000);
      const err: any = new Error(`Account temporarily locked. Try again in ${remainingSeconds}s or use OTP.`);
      err.code = 'PIN_LOCKED';
      err.lockedUntil = lockedUntil;
      throw err;
    }

    const storedPin = this.state.pins[user.id];
    if (!storedPin || storedPin !== pin) {
      const attempts = (this.state.pinFailedAttempts[user.id] || 0) + 1;
      this.state.pinFailedAttempts[user.id] = attempts;
      if (attempts >= 5) {
        this.state.pinLockedUntil[user.id] = Date.now() + 15 * 60 * 1000;
        const err: any = new Error('Account temporarily locked due to 5 failed PIN attempts. Try again in 15 minutes or log in with OTP.');
        err.code = 'PIN_LOCKED';
        err.lockedUntil = this.state.pinLockedUntil[user.id];
        throw err;
      }
      const err: any = new Error('Incorrect PIN or phone number not found');
      err.code = 'INVALID_CREDENTIALS';
      throw err;
    }

    this.state.pinFailedAttempts[user.id] = 0;
    delete this.state.pinLockedUntil[user.id];

    return {
      user: { ...user, hasPin: true },
      token: `mock-token-${user.id}`,
    };
  }

  public setPin(userId: string, pin: string): { success: boolean; hasPin: boolean } {
    this.state.pins[userId] = pin;
    if (this.state.users[userId]) {
      this.state.users[userId].hasPin = true;
    }
    return { success: true, hasPin: true };
  }

  public removePin(userId: string): { success: boolean; hasPin: boolean } {
    delete this.state.pins[userId];
    if (this.state.users[userId]) {
      this.state.users[userId].hasPin = false;
    }
    return { success: true, hasPin: false };
  }

  public switchActiveRole(userId: string, activeRole: UserRole): User {
    const user = this.state.users[userId];
    if (!user) {
      throw new Error('User not found');
    }
    const roles = user.roles || [user.role];
    if (!roles.includes(activeRole)) {
      throw new Error('Cannot switch to role user does not possess');
    }
    user.activeRole = activeRole;
    user.role = activeRole;
    return { ...user };
  }

  public addRole(userId: string, role: UserRole): User {
    const user = this.state.users[userId];
    if (!user) {
      throw new Error('User not found');
    }
    const roles = user.roles || [user.role];
    if (!roles.includes(role)) {
      roles.push(role);
      user.roles = roles;
    }
    return { ...user };
  }

  public removeRole(userId: string, role: UserRole): User {
    const user = this.state.users[userId];
    if (!user) {
      throw new Error('User not found');
    }
    const roles = user.roles || [user.role];
    if (roles.length <= 1) {
      throw new Error('At least one role is required. The last role cannot be removed.');
    }
    user.roles = roles.filter((r) => r !== role);
    if (user.activeRole === role) {
      user.activeRole = user.roles[0];
      user.role = user.roles[0];
    }
    return { ...user };
  }

  public getTrustedCircle(userId: string): { contacts: EmergencyContact[]; count: number; maxLimit: number } {
    const user = this.state.users[userId];
    if (!user) {
      throw new Error('User not found');
    }
    const contacts = (user.emergencyContacts || []).map((c, idx) => ({
      id: c.id || `tc-${idx + 1}`,
      name: c.name,
      phone: c.phone,
      relation: c.relation || 'friend',
      receiveSosAlerts: c.receiveSosAlerts !== false,
      seeVisitStatus: !!c.seeVisitStatus,
      inviteStatus: c.inviteStatus || 'accepted',
      createdAt: c.createdAt || new Date().toISOString(),
    }));
    return {
      contacts,
      count: contacts.length,
      maxLimit: 10,
    };
  }

  public addTrustedContact(
    userId: string,
    data: {
      name: string;
      phone: string;
      relation: string;
      receiveSosAlerts?: boolean;
      seeVisitStatus?: boolean;
      inviteStatus?: 'pending' | 'accepted';
    }
  ): { contact: EmergencyContact; contacts: EmergencyContact[]; count: number; maxLimit: number } {
    const user = this.state.users[userId];
    if (!user) throw new Error('User not found');
    user.emergencyContacts = user.emergencyContacts || [];

    if (user.emergencyContacts.length >= 10) {
      const err: any = new Error('Trusted circle limit reached (maximum 10 people)');
      err.code = 'CIRCLE_LIMIT_REACHED';
      throw err;
    }

    if (!data.name || !data.name.trim()) throw new Error('Contact name is required');
    const cleanPhone = (data.phone || '').replace(/\D/g, '');
    if (cleanPhone.length < 10) throw new Error('A valid 10-digit phone number is required');

    if (data.seeVisitStatus && user.consentShareVisitsWithFamily === false) {
      const err: any = new Error("Cannot enable visit status visibility without the senior citizen's consent");
      err.code = 'SENIOR_CONSENT_REQUIRED';
      throw err;
    }

    const newContact: EmergencyContact = {
      id: `tc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: data.name.trim(),
      phone: data.phone.startsWith('+91') ? data.phone.trim() : `+91 ${cleanPhone.slice(-10)}`,
      relation: data.relation || 'friend',
      receiveSosAlerts: data.receiveSosAlerts !== false,
      seeVisitStatus: !!data.seeVisitStatus,
      inviteStatus: data.inviteStatus || 'pending',
      createdAt: new Date().toISOString(),
    };

    user.emergencyContacts.push(newContact);
    return {
      contact: newContact,
      contacts: user.emergencyContacts,
      count: user.emergencyContacts.length,
      maxLimit: 10,
    };
  }

  public updateTrustedContact(
    userId: string,
    contactId: string,
    updates: {
      receiveSosAlerts?: boolean;
      seeVisitStatus?: boolean;
      inviteStatus?: 'pending' | 'accepted';
      name?: string;
      relation?: string;
    }
  ): { contact: EmergencyContact; contacts: EmergencyContact[] } {
    const user = this.state.users[userId];
    if (!user) throw new Error('User not found');
    user.emergencyContacts = user.emergencyContacts || [];
    const contact = user.emergencyContacts.find((c, idx) => c.id === contactId || `tc-${idx + 1}` === contactId);
    if (!contact) throw new Error('Contact not found');

    if (updates.seeVisitStatus === true) {
      if (user.consentShareVisitsWithFamily === false) {
        const err: any = new Error("Cannot enable visit status visibility without the senior citizen's consent");
        err.code = 'SENIOR_CONSENT_REQUIRED';
        throw err;
      }
      contact.seeVisitStatus = true;
    } else if (updates.seeVisitStatus === false) {
      contact.seeVisitStatus = false;
    }

    if (updates.receiveSosAlerts !== undefined) contact.receiveSosAlerts = updates.receiveSosAlerts;
    if (updates.inviteStatus !== undefined) contact.inviteStatus = updates.inviteStatus;
    if (updates.name !== undefined) contact.name = updates.name.trim();
    if (updates.relation !== undefined) contact.relation = updates.relation;

    return { contact, contacts: user.emergencyContacts };
  }

  public removeTrustedContact(
    userId: string,
    contactId: string
  ): { success: boolean; contacts: EmergencyContact[]; count: number } {
    const user = this.state.users[userId];
    if (!user) throw new Error('User not found');
    user.emergencyContacts = user.emergencyContacts || [];
    const initial = user.emergencyContacts.length;
    user.emergencyContacts = user.emergencyContacts.filter((c, idx) => c.id !== contactId && `tc-${idx + 1}` !== contactId);
    if (user.emergencyContacts.length === initial) throw new Error('Contact not found');
    return { success: true, contacts: user.emergencyContacts, count: user.emergencyContacts.length };
  }

  public updateConsent(userId: string, consent: boolean): boolean {
    const user = this.state.users[userId];
    if (user) {
      user.consentShareVisitsWithFamily = consent;
    }
    return consent;
  }

  // --- STAGE 13: IMPACT, BADGES & CERTIFICATES ---
  public getImpactStats(userId: string): UserImpactStats {
    if (userId === 'u-vol-new') {
      return {
        userId,
        totalMinutes: 0,
        totalHours: 0,
        visitCount: 0,
        distinctSeniorsHelped: 0,
        monthsActive: 0,
        firstVisitDate: null,
        lastVisitDate: null,
      };
    }
    if (userId === 'u-vol-2') {
      return {
        userId,
        totalMinutes: 720,
        totalHours: 12,
        visitCount: 4,
        distinctSeniorsHelped: 4,
        monthsActive: 3,
        firstVisitDate: '2026-08-10T14:00:00.000Z',
        lastVisitDate: '2026-10-24T14:00:00.000Z',
      };
    }
    if (userId === 'u-vol-nisha') {
      return {
        userId,
        totalMinutes: 900,
        totalHours: 15,
        visitCount: 5,
        distinctSeniorsHelped: 4,
        monthsActive: 4,
        firstVisitDate: '2026-07-20T14:00:00.000Z',
        lastVisitDate: '2026-10-18T13:00:00.000Z',
      };
    }
    if (userId === 'u-vol-karan') {
      return {
        userId,
        totalMinutes: 360,
        totalHours: 6,
        visitCount: 2,
        distinctSeniorsHelped: 2,
        monthsActive: 2,
        firstVisitDate: '2026-09-15T15:00:00.000Z',
        lastVisitDate: '2026-10-20T13:00:00.000Z',
      };
    }
    return {
      userId,
      totalMinutes: 1080,
      totalHours: 18,
      visitCount: 6,
      distinctSeniorsHelped: 4,
      monthsActive: 3,
      firstVisitDate: '2026-08-15T15:00:00.000Z',
      lastVisitDate: '2026-10-12T16:00:00.000Z',
    };
  }

  public getBadges(userId: string): { earned: EarnedBadge[]; next: NextBadge | null } {
    if (userId === 'u-vol-new') {
      return {
        earned: [],
        next: {
          id: 'badge-first-visit',
          name: 'First Steps',
          nameHi: 'पहली मदद',
          description: 'Completed your very first volunteer visit with care and dedication.',
          descriptionHi: 'देखभाल और समर्पण के साथ अपनी पहली स्वयंसेवी यात्रा पूरी की।',
          tier: 'bronze',
          thresholdHours: 1,
          hoursRemaining: 1,
          progressPercent: 0,
          tbiNotice: 'TBI to confirm',
        },
      };
    }
    return {
      earned: [
        {
          id: 'badge-first-visit',
          name: 'First Steps',
          nameHi: 'पहली मदद',
          description: 'Completed your very first volunteer visit with care and dedication.',
          descriptionHi: 'देखभाल और समर्पण के साथ अपनी पहली स्वयंसेवी यात्रा पूरी की।',
          tier: 'bronze',
          thresholdHours: 0,
          earnedAt: '2026-08-15T15:00:00.000Z',
          tbiNotice: 'TBI to confirm',
        },
        {
          id: 'badge-bronze-10h',
          name: 'Bronze Helper',
          nameHi: 'कांस्य सहायक',
          description: 'Contributed 10+ hours of companionship and active community care.',
          descriptionHi: 'साथ और सक्रिय सामुदायिक देखभाल के लिए 10+ घंटे समर्पित किए।',
          tier: 'bronze',
          thresholdHours: 10,
          earnedAt: '2026-09-24T17:00:00.000Z',
          tbiNotice: 'TBI to confirm',
        },
      ],
      next: {
        id: 'badge-silver-25h',
        name: 'Silver Champion',
        nameHi: 'रजत चैंपियन',
        description: 'Dedicated 25+ hours of heartfelt community support for elders.',
        descriptionHi: 'बुजुर्गों के लिए 25+ घंटे की हार्दिक सामुदायिक सहायता समर्पित की।',
        tier: 'silver',
        thresholdHours: 25,
        hoursRemaining: 7,
        progressPercent: 53,
        tbiNotice: 'TBI to confirm',
      },
    };
  }

  public getCertificateStatus(userId: string): VolunteerCertificateStatusResponse {
    const user = this.state.users[userId];
    const stats = this.getImpactStats(userId);

    if (userId === 'u-vol-nisha') {
      return {
        state: 'approved',
        certificate: {
          volunteerId: userId,
          volunteerName: user?.name || 'Nisha Patel',
          hours: 15,
          totalMinutes: 900,
          issuedMinutesSnapshot: 900,
          period: 'Jul 2026 – Oct 2026',
          unit: 'Jaipur Central Unit',
          issueDate: '21 Oct 2026',
          certificateNumber: 'TBI-CERT-2026-0001',
          isEligible: true,
          minimumHoursRequired: 10,
          thresholdNotice: 'TBI to confirm',
          isSample: true,
          sample: true,
          signatoryPlaceholder: '[Authorised signatory: to be added by TBI]',
          disclaimer: 'Sample certificate: not official until approved by TBI',
          status: 'approved',
        },
      };
    }

    if (userId === 'u-vol-2') {
      return {
        state: 'requested',
        reason: 'Requested on 25 Oct 2026, your unit admin will review.',
        request: {
          id: 'cr-amit-1',
          volunteerId: 'u-vol-2',
          volunteerName: 'Amit Patel',
          unitId: 'unit-jaipur-1',
          status: 'requested',
          requestedAt: '2026-10-25T10:00:00.000Z',
          hoursAtRequest: 720,
          visitsAtRequest: 4,
          periodFrom: '2026-08-10T14:00:00.000Z',
          periodTo: '2026-10-24T14:00:00.000Z',
          verificationStatusAtRequest: 'verified',
          adminChecklist: {
            hoursMatchLedger: true,
            identityVerified: true,
            noOpenConcern: true,
            notSuspended: true,
          },
          history: [],
          createdAt: '2026-10-25T10:00:00.000Z',
          updatedAt: '2026-10-25T10:00:00.000Z',
        },
      };
    }

    if (userId === 'u-vol-karan') {
      return {
        state: 'rejected',
        reason: 'Please complete 10 hours first',
        progress: {
          currentMinutes: stats.totalMinutes,
          requiredMinutes: 600,
          isVerified: true,
        },
        request: {
          id: 'cr-karan-1',
          volunteerId: 'u-vol-karan',
          volunteerName: 'Karan Mehra',
          unitId: 'unit-jaipur-1',
          status: 'rejected',
          requestedAt: '2026-10-22T14:00:00.000Z',
          hoursAtRequest: 360,
          visitsAtRequest: 2,
          periodFrom: '2026-09-15T15:00:00.000Z',
          periodTo: '2026-10-20T13:00:00.000Z',
          verificationStatusAtRequest: 'verified',
          adminChecklist: {
            hoursMatchLedger: false,
            identityVerified: true,
            noOpenConcern: true,
            notSuspended: true,
          },
          decisionReason: 'Please complete 10 hours first',
          history: [],
          createdAt: '2026-10-22T14:00:00.000Z',
          updatedAt: '2026-10-23T10:00:00.000Z',
        },
      };
    }

    if ((this.state as any).dynamicCertificateRequest && (this.state as any).dynamicCertificateRequest.volunteerId === userId) {
      return {
        state: 'requested',
        reason: 'Your certificate request is currently under review by your unit admin.',
        request: (this.state as any).dynamicCertificateRequest,
      };
    }

    if (stats.totalMinutes >= 600) {
      return {
        state: 'eligible',
        progress: {
          currentMinutes: stats.totalMinutes,
          requiredMinutes: 600,
          isVerified: true,
        },
      };
    }

    return {
      state: 'not_eligible',
      reason: `Available after 10 hours (currently ${stats.totalHours}h).`,
      progress: {
        currentMinutes: stats.totalMinutes,
        requiredMinutes: 600,
        isVerified: false,
      },
    };
  }

  public createCertificateRequest(userId: string): CertificateRequest {
    const user = this.state.users[userId];
    const stats = this.getImpactStats(userId);
    const req: CertificateRequest = {
      id: `cr-dyn-${Date.now()}`,
      volunteerId: userId,
      volunteerName: user?.name || 'Volunteer',
      unitId: user?.unitId || 'unit-jaipur-1',
      status: 'requested',
      requestedAt: new Date().toISOString(),
      hoursAtRequest: stats.totalMinutes,
      visitsAtRequest: stats.visitCount,
      periodFrom: stats.firstVisitDate || new Date().toISOString(),
      periodTo: stats.lastVisitDate || new Date().toISOString(),
      verificationStatusAtRequest: 'verified',
      adminChecklist: {
        hoursMatchLedger: true,
        identityVerified: true,
        noOpenConcern: true,
        notSuspended: true,
      },
      history: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    (this.state as any).dynamicCertificateRequest = req;
    return req;
  }

  public getCertificate(userId: string): VolunteerCertificate {
    const statusRes = this.getCertificateStatus(userId);
    if (statusRes.certificate) return statusRes.certificate;

    const user = this.state.users[userId];
    const stats = this.getImpactStats(userId);
    const isEligible = stats.totalHours >= 10;
    return {
      volunteerId: userId,
      volunteerName: user?.name || (isEligible ? 'Riya Sharma' : 'Kavita Sharma'),
      hours: stats.totalHours,
      totalMinutes: stats.totalMinutes,
      period: isEligible ? 'Aug 2026 – Oct 2026' : 'No service yet',
      unit: 'Jaipur Central Unit',
      issueDate: '01 Nov 2026',
      certificateNumber: isEligible ? 'TBI-CERT-2026-PREVIEW' : 'TBI-CERT-PENDING',
      isEligible,
      minimumHoursRequired: 10,
      thresholdNotice: 'TBI to confirm',
      isSample: true,
      sample: true,
      signatoryPlaceholder: '[Authorised signatory: to be added by TBI]',
      disclaimer: 'Sample certificate: not official until approved by TBI',
    };
  }

  // --- STAGE 13-3: THANK-YOU NOTES ---
  public getThankYouNotes(params?: {
    toVolunteerId?: string;
    visitId?: string;
    includeHidden?: boolean;
  }): ThankYouNote[] {
    let list = this.state.thankYouNotes || [];
    if (params?.toVolunteerId) {
      list = list.filter(n => n.toVolunteerId === params.toVolunteerId);
    }
    if (params?.visitId) {
      list = list.filter(n => n.visitId === params.visitId);
    }
    if (!params?.includeHidden) {
      list = list.filter(n => !n.hiddenByVolunteer);
    }
    return list;
  }

  public hasThankYouNoteForVisit(visitId: string): boolean {
    return (this.state.thankYouNotes || []).some(n => n.visitId === visitId);
  }

  public addThankYouNote(params: {
    visitId: string;
    senderUserId: string;
    text: string;
    presetKey?: string;
  }): ThankYouNote {
    const { visitId, senderUserId, text, presetKey } = params;
    if (!this.state.thankYouNotes) {
      this.state.thankYouNotes = [];
    }

    if (this.hasThankYouNoteForVisit(visitId)) {
      throw new Error('A thank-you note has already been sent for this visit.');
    }

    const visit = this.state.visits.find(v => v.id === visitId);
    const sender = this.state.users[senderUserId];
    const volunteerId = visit?.volunteerId || 'u-vol-1';

    const newNote: ThankYouNote = {
      id: `ty-${Date.now()}`,
      visitId,
      fromSeniorId: visit?.seniorId || senderUserId,
      fromSeniorName: sender?.name || visit?.seniorName || 'Senior Member',
      toVolunteerId: volunteerId,
      text: text.trim(),
      presetKey,
      createdAt: new Date().toISOString(),
      hiddenByVolunteer: false,
    };

    this.state.thankYouNotes.unshift(newNote);

    // Volunteer notification
    this.state.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: volunteerId,
      title: 'Warm Thank-You Note Received!',
      body: `You received a heartfelt thank-you note from ${newNote.fromSeniorName}.`,
      read: false,
      createdAt: new Date().toISOString(),
    });

    return newNote;
  }

  public hideThankYouNote(noteId: string, volunteerId: string, hide = true): ThankYouNote {
    const note = (this.state.thankYouNotes || []).find(n => n.id === noteId);
    if (!note) {
      throw new Error('Thank-you note not found.');
    }
    note.hiddenByVolunteer = hide;
    return note;
  }
}

export const localMockStore = new LocalMockStore();

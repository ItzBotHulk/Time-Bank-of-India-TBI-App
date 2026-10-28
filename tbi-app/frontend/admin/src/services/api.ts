import type { AdminSummary, User, HelpRequest } from '../types';


const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';

const FALLBACK_SUMMARY: AdminSummary = {
  unitId: 'unit-jaipur-1',
  unitName: 'Jaipur Unit',
  pendingApprovals: 12,
  openRequests: 8,
  visitsThisMonth: 64,
  hoursServed: 138,
};

const FALLBACK_REQUESTS: HelpRequest[] = [
  {
    id: 'req-1',
    seniorId: 'u-sen-1',
    seniorName: 'Asha Devi',
    requestedBy: 'u-sen-1',
    service: 'Company visit',
    date: 'Saturday',
    time: '4:00 PM',
    location: 'Bapu Nagar, Jaipur',
    status: 'matched',
    volunteerId: 'u-vol-1',
    volunteerName: 'Riya S.',
    createdAt: '2026-10-25T10:00:00.000Z',
  },
  {
    id: 'req-2',
    seniorId: 'u-sen-2',
    seniorName: 'R. Kumar',
    requestedBy: 'u-sen-2',
    service: 'Hospital visit',
    date: 'Tomorrow',
    time: '10:00 AM',
    location: 'SMS Hospital, Jaipur',
    status: 'pending',
    volunteerName: 'Not assigned',
    createdAt: '2026-10-26T08:30:00.000Z',
  },
  {
    id: 'req-3',
    seniorId: 'u-sen-3',
    seniorName: 'M. Sharma',
    requestedBy: 'u-sen-3',
    service: 'Tech help',
    date: 'Sunday',
    time: '11:00 AM',
    location: 'Malviya Nagar, Jaipur',
    status: 'completed',
    volunteerId: 'u-vol-2',
    volunteerName: 'Amit P.',
    createdAt: '2026-10-24T14:15:00.000Z',
  },
  {
    id: 'req-4',
    seniorId: 'u-sen-4',
    seniorName: 'S. Gupta',
    requestedBy: 'u-sen-4',
    service: 'Errands',
    date: 'Tomorrow',
    time: '2:00 PM',
    location: 'Vaishali Nagar, Jaipur',
    status: 'pending',
    volunteerName: 'Not assigned',
    createdAt: '2026-10-27T09:00:00.000Z',
  },
];

const FALLBACK_MEMBERS: User[] = [
  {
    id: 'u-sen-1',
    name: 'Asha Devi',
    phone: '+91 98111 22334',
    role: 'senior',
    language: 'hi',
    unitId: 'unit-jaipur-1',
    status: 'active',
  },
  {
    id: 'u-vol-1',
    name: 'Riya Sharma',
    phone: '+91 98765 43210',
    role: 'volunteer',
    language: 'en',
    unitId: 'unit-jaipur-1',
    status: 'active',
  },
  {
    id: 'u-vol-2',
    name: 'Amit Patel',
    phone: '+91 98765 43211',
    role: 'volunteer',
    language: 'hi',
    unitId: 'unit-jaipur-1',
    status: 'active',
  },
  {
    id: 'u-vol-3',
    name: 'Priya Joshi',
    phone: '+91 98765 43212',
    role: 'volunteer',
    language: 'en',
    unitId: 'unit-jaipur-1',
    status: 'pending',
  },
  {
    id: 'u-sen-2',
    name: 'R. Kumar',
    phone: '+91 98222 55667',
    role: 'senior',
    language: 'en',
    unitId: 'unit-jaipur-1',
    status: 'active',
  },
];

export const adminApi = {
  async getSummary(unitId: string = 'unit-jaipur-1'): Promise<AdminSummary> {
    try {
      const res = await fetch(`${API_BASE}/admin/summary?unitId=${unitId}`, {
        headers: { 'x-mock-user-id': 'u-adm-1', 'x-mock-role': 'unit_admin' },
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Offline fallback
    }
    return FALLBACK_SUMMARY;
  },

  async getMembers(): Promise<User[]> {
    try {
      const res = await fetch(`${API_BASE}/admin/members`, {
        headers: { 'x-mock-user-id': 'u-adm-1', 'x-mock-role': 'unit_admin' },
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Offline fallback
    }
    return FALLBACK_MEMBERS;
  },

  async addMember(member: {
    name: string;
    phone: string;
    role: string;
    unit?: string;
    city?: string;
    language?: 'en' | 'hi';
  }): Promise<User | null> {
    try {
      const res = await fetch(`${API_BASE}/admin/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-mock-user-id': 'u-adm-1',
          'x-mock-role': 'unit_admin',
        },
        body: JSON.stringify(member),
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Offline fallback
    }
    const cleanPhone = member.phone.replace(/\D/g, '');
    const newMember: User = {
      id: `u-${member.role.slice(0, 3)}-${Date.now()}`,
      name: member.name,
      phone: member.phone.startsWith('+91') ? member.phone : `+91 ${cleanPhone.slice(-10)}`,
      role: member.role as any,
      language: member.language || 'en',
      unitId: member.unit || 'unit-jaipur-1',
      status: 'active',
    };
    FALLBACK_MEMBERS.unshift(newMember);
    return newMember;
  },

  async importMembers(members: Array<{
    name: string;
    phone: string;
    role: string;
    unit?: string;
    city?: string;
    language?: 'en' | 'hi';
  }>): Promise<User[]> {
    try {
      const res = await fetch(`${API_BASE}/admin/members/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-mock-user-id': 'u-adm-1',
          'x-mock-role': 'unit_admin',
        },
        body: JSON.stringify({ members }),
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Offline fallback
    }
    const created: User[] = members.map((m, idx) => {
      const cleanPhone = m.phone.replace(/\D/g, '');
      return {
        id: `u-${m.role.slice(0, 3)}-${Date.now()}-${idx}`,
        name: m.name,
        phone: m.phone.startsWith('+91') ? m.phone : `+91 ${cleanPhone.slice(-10)}`,
        role: m.role as any,
        language: m.language || 'en',
        unitId: m.unit || 'unit-jaipur-1',
        status: 'active',
      };
    });
    FALLBACK_MEMBERS.unshift(...created);
    return created;
  },

  async updateMemberStatus(id: string, status: User['status']): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/admin/members/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-mock-user-id': 'u-adm-1',
          'x-mock-role': 'unit_admin',
        },
        body: JSON.stringify({ status }),
      });
      return res.ok;
    } catch {
      return true;
    }
  },

  async getRequests(): Promise<HelpRequest[]> {
    try {
      const res = await fetch(`${API_BASE}/requests`, {
        headers: { 'x-mock-user-id': 'u-adm-1', 'x-mock-role': 'unit_admin' },
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Offline fallback
    }
    return FALLBACK_REQUESTS;
  },

  async assignVolunteer(requestId: string, volunteerId: string): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/requests/${requestId}/accept`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-mock-user-id': volunteerId,
          'x-mock-role': 'volunteer',
        },
      });
      return res.ok;
    } catch {
      return true;
    }
  },

  async getReports(): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/admin/reports`, {
        headers: { 'x-mock-user-id': 'u-adm-1', 'x-mock-role': 'unit_admin' },
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Fallback
    }
    return {
      totalRequests: 4,
      totalVisits: 3,
      totalCreditsTransacted: 4,
      requests: FALLBACK_REQUESTS,
    };
  },
};

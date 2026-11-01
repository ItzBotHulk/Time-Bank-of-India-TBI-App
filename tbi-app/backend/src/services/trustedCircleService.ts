import { dataStore } from '../data/store';
import { EmergencyContact } from '../models/types';

export class TrustedCircleService {
  public static readonly MAX_LIMIT = 10;

  /**
   * Retrieve trusted circle for user
   */
  public static getCircle(userId: string): { contacts: EmergencyContact[]; count: number; maxLimit: number } {
    const user = dataStore.getUserById(userId);
    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    const contacts: EmergencyContact[] = (user.emergencyContacts || []).map((c, idx) => ({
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
      maxLimit: this.MAX_LIMIT,
    };
  }

  /**
   * Add a trusted contact (max 10, requires valid fields)
   */
  public static addContact(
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
    const user = dataStore.getUserById(userId);
    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    user.emergencyContacts = user.emergencyContacts || [];

    // 1. Strict 10-person limit check
    if (user.emergencyContacts.length >= this.MAX_LIMIT) {
      const err: any = new Error(`Trusted circle limit reached (maximum ${this.MAX_LIMIT} people)`);
      err.statusCode = 400;
      err.code = 'CIRCLE_LIMIT_REACHED';
      throw err;
    }

    // 2. Validate name
    if (!data.name || !data.name.trim()) {
      const err: any = new Error('Contact name is required');
      err.statusCode = 400;
      throw err;
    }

    // 3. Validate phone
    const cleanPhone = (data.phone || '').replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      const err: any = new Error('A valid 10-digit phone number is required');
      err.statusCode = 400;
      throw err;
    }

    // 4. Validate relation (family, neighbour, friend)
    const validRelations = ['family', 'neighbour', 'friend'];
    const relationLower = (data.relation || 'friend').trim().toLowerCase();
    const relation = validRelations.includes(relationLower) ? relationLower : 'friend';

    // 5. Permission check: seeVisitStatus requires senior's consent
    const requestedSeeVisitStatus = !!data.seeVisitStatus;
    if (requestedSeeVisitStatus && user.consentShareVisitsWithFamily === false) {
      const err: any = new Error("Cannot enable visit status visibility without the senior citizen's consent");
      err.statusCode = 403;
      err.code = 'SENIOR_CONSENT_REQUIRED';
      throw err;
    }

    const newContact: EmergencyContact = {
      id: `tc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: data.name.trim(),
      phone: data.phone.startsWith('+91') ? data.phone.trim() : `+91 ${cleanPhone.slice(-10)}`,
      relation,
      receiveSosAlerts: data.receiveSosAlerts !== false, // on by default (true)
      seeVisitStatus: requestedSeeVisitStatus, // off by default (false)
      inviteStatus: data.inviteStatus || 'pending', // mock invite state
      createdAt: new Date().toISOString(),
    };

    user.emergencyContacts.push(newContact);

    return {
      contact: newContact,
      contacts: user.emergencyContacts,
      count: user.emergencyContacts.length,
      maxLimit: this.MAX_LIMIT,
    };
  }

  /**
   * Update contact toggles or invite status
   */
  public static updateContact(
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
    const user = dataStore.getUserById(userId);
    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    user.emergencyContacts = user.emergencyContacts || [];
    const contact = user.emergencyContacts.find(
      (c, idx) => c.id === contactId || `tc-${idx + 1}` === contactId
    );

    if (!contact) {
      const err: any = new Error('Contact not found in trusted circle');
      err.statusCode = 404;
      throw err;
    }

    // If attempting to enable seeVisitStatus, check senior's consent
    if (updates.seeVisitStatus === true) {
      if (user.consentShareVisitsWithFamily === false) {
        const err: any = new Error("Cannot enable visit status visibility without the senior citizen's consent");
        err.statusCode = 403;
        err.code = 'SENIOR_CONSENT_REQUIRED';
        throw err;
      }
      contact.seeVisitStatus = true;
    } else if (updates.seeVisitStatus === false) {
      contact.seeVisitStatus = false;
    }

    if (updates.receiveSosAlerts !== undefined) {
      contact.receiveSosAlerts = updates.receiveSosAlerts;
    }

    if (updates.inviteStatus !== undefined) {
      contact.inviteStatus = updates.inviteStatus;
    }

    if (updates.name !== undefined && updates.name.trim()) {
      contact.name = updates.name.trim();
    }

    if (updates.relation !== undefined) {
      const rLower = updates.relation.trim().toLowerCase();
      contact.relation = ['family', 'neighbour', 'friend'].includes(rLower) ? rLower : 'friend';
    }

    return {
      contact,
      contacts: user.emergencyContacts,
    };
  }

  /**
   * Remove contact from trusted circle
   */
  public static removeContact(
    userId: string,
    contactId: string
  ): { success: boolean; contacts: EmergencyContact[]; count: number } {
    const user = dataStore.getUserById(userId);
    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    user.emergencyContacts = user.emergencyContacts || [];
    const initialCount = user.emergencyContacts.length;

    user.emergencyContacts = user.emergencyContacts.filter(
      (c, idx) => c.id !== contactId && `tc-${idx + 1}` !== contactId
    );

    if (user.emergencyContacts.length === initialCount) {
      const err: any = new Error('Contact not found in trusted circle');
      err.statusCode = 404;
      throw err;
    }

    return {
      success: true,
      contacts: user.emergencyContacts,
      count: user.emergencyContacts.length,
    };
  }
}


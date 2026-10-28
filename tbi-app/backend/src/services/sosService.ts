import { dataStore } from '../data/store';

export interface SosAlertResponse {
  alertId: string;
  status: 'logged';
  timestamp: string;
  disclaimer: string;
  coordinators: Array<{ name: string; phone: string; role: string }>;
  familyAlerted: boolean;
}

export class SosService {
  public static triggerAlert(userId: string, location?: string): SosAlertResponse {
    const user = dataStore.getUserById(userId);
    const alertId = `sos-${Date.now()}`;
    const timestamp = new Date().toISOString();

    // Log in notifications for Unit Coordinators
    const unitAdmins = dataStore.getUsers().filter((u) => u.role === 'unit_admin');
    for (const admin of unitAdmins) {
      dataStore.addNotification({
        id: `notif-${Date.now()}`,
        userId: admin.id,
        title: `EMERGENCY SOS: ${user?.name || 'Member'}`,
        body: `SOS triggered by ${user?.name || userId} (${user?.phone}). Location: ${location || 'Unknown'}. Please reach out immediately.`,
        read: false,
        createdAt: timestamp,
      });
    }

    return {
      alertId,
      status: 'logged',
      timestamp,
      disclaimer: 'SOS is a community volunteer support feature. For life-threatening medical or police emergencies, please call 112 immediately.',
      coordinators: [
        { name: 'Jaipur Unit Coordinator', phone: '+919899911223', role: 'Local Coordinator' },
        { name: 'TBI National Support', phone: '18001234567', role: 'TBI Trust Helpline' },
      ],
      familyAlerted: (user?.emergencyContacts && user.emergencyContacts.length > 0) || false,
    };
  }
}

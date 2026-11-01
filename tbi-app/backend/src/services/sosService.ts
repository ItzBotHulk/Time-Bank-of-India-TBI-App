import { dataStore } from '../data/store';

export interface SosAlertResponse {
  alertId: string;
  status: 'logged';
  timestamp: string;
  disclaimer: string;
  coordinators: Array<{ name: string; phone: string; role: string }>;
  familyAlerted: boolean;
  circleAlertedCount: number;
  circleRecipients: Array<{ name: string; relation: string; phoneLast4: string }>;
}

export class SosService {
  public static triggerAlert(userId: string, location?: string): SosAlertResponse {
    const user = dataStore.getUserById(userId);
    const alertId = `sos-${Date.now()}`;
    const timestamp = new Date().toISOString();

    // 1. Log in notifications for Unit Coordinators
    const unitAdmins = dataStore.getUsers().filter((u) => u.role === 'unit_admin');
    for (const admin of unitAdmins) {
      dataStore.addNotification({
        id: `notif-${Date.now()}-${admin.id}`,
        userId: admin.id,
        title: `EMERGENCY SOS: ${user?.name || 'Member'}`,
        body: `SOS triggered by ${user?.name || userId} (${user?.phone ? user.phone.slice(-4) : ''}). Location: ${location || 'Unknown'}. Please reach out immediately.`,
        read: false,
        createdAt: timestamp,
      });
    }

    // 2. Alert Trusted Circle contacts with receiveSosAlerts: true
    const allContacts = user?.emergencyContacts || [];
    const activeCircle = allContacts.filter((c) => c.receiveSosAlerts !== false);

    const circleRecipients = activeCircle.map((c) => {
      // Check if contact corresponds to a registered member in system (e.g. u-fam-1)
      const cleanPhone = (c.phone || '').replace(/\D/g, '').slice(-10);
      const matched = dataStore.getUsers().find((u) => u.phone.replace(/\D/g, '').endsWith(cleanPhone));
      if (matched) {
        dataStore.addNotification({
          id: `notif-circle-${Date.now()}-${matched.id}`,
          userId: matched.id,
          title: `EMERGENCY SOS: ${user?.name || 'Trusted Circle Member'}`,
          body: `Emergency alert from ${user?.name || 'Trusted Contact'}. Location: ${location || 'Jaipur'}. Please check in immediately.`,
          read: false,
          createdAt: timestamp,
        });
      }

      return {
        name: c.name,
        relation: c.relation,
        phoneLast4: c.phone ? c.phone.slice(-4) : '0000',
      };
    });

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
      circleAlertedCount: activeCircle.length,
      circleRecipients,
    };
  }
}

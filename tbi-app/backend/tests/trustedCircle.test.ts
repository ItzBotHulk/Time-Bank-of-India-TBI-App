import request from 'supertest';
import { app } from '../src/index';
import { dataStore } from '../src/data/store';

describe('Stage 12-6: Trusted Circle Backend Specifications', () => {
  beforeEach(() => {
    dataStore.reset();
  });

  describe('1. 10-Person Maximum Limit Enforcement', () => {
    it('allows adding contacts up to the maximum limit of 10', async () => {
      // Clear contacts for testing
      const user = dataStore.getUserById('u-sen-1')!;
      user.emergencyContacts = [];

      for (let i = 1; i <= 10; i++) {
        const res = await request(app)
          .post('/api/me/circle')
          .set('x-mock-user-id', 'u-sen-1')
          .send({
            name: `Contact Person ${i}`,
            phone: `+91 98765 000${i.toString().padStart(2, '0')}`,
            relation: i % 2 === 0 ? 'family' : i % 3 === 0 ? 'neighbour' : 'friend',
          });

        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.count).toBe(i);
        expect(res.body.maxLimit).toBe(10);
      }

      const getRes = await request(app)
        .get('/api/me/circle')
        .set('x-mock-user-id', 'u-sen-1');

      expect(getRes.status).toBe(200);
      expect(getRes.body.count).toBe(10);
      expect(getRes.body.contacts).toHaveLength(10);
    }, 15000);

    it('rejects adding an 11th contact with 400 and CIRCLE_LIMIT_REACHED error', async () => {
      const user = dataStore.getUserById('u-sen-1')!;
      user.emergencyContacts = [];

      // Fill 10 contacts
      for (let i = 1; i <= 10; i++) {
        user.emergencyContacts.push({
          id: `tc-seed-${i}`,
          name: `Contact ${i}`,
          phone: `+91 98000 0000${i}`,
          relation: 'friend',
          receiveSosAlerts: true,
          seeVisitStatus: false,
          inviteStatus: 'accepted',
        });
      }

      // Try 11th contact
      const res = await request(app)
        .post('/api/me/circle')
        .set('x-mock-user-id', 'u-sen-1')
        .send({
          name: 'Eleventh Contact',
          phone: '+91 99999 99999',
          relation: 'neighbour',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('CIRCLE_LIMIT_REACHED');
      expect(res.body.error.message).toMatch(/maximum 10/i);
    });
  });

  describe('2. Permissions and Toggles', () => {
    it('sets receiveSosAlerts=true and seeVisitStatus=false by default on new contact', async () => {
      const user = dataStore.getUserById('u-sen-1')!;
      user.emergencyContacts = [];

      const res = await request(app)
        .post('/api/me/circle')
        .set('x-mock-user-id', 'u-sen-1')
        .send({
          name: 'Deepak Verma',
          phone: '+91 98765 11223',
          relation: 'neighbour',
        });

      expect(res.status).toBe(201);
      expect(res.body.contact.receiveSosAlerts).toBe(true);
      expect(res.body.contact.seeVisitStatus).toBe(false);
      expect(res.body.contact.inviteStatus).toBe('pending');
    });

    it('blocks seeVisitStatus toggle when senior citizen has not consented to visit sharing', async () => {
      const user = dataStore.getUserById('u-sen-1')!;
      user.consentShareVisitsWithFamily = false; // Senior explicitly disabled visit sharing
      user.emergencyContacts = [
        {
          id: 'tc-101',
          name: 'Sunil Rao',
          phone: '+91 98111 22334',
          relation: 'family',
          receiveSosAlerts: true,
          seeVisitStatus: false,
          inviteStatus: 'accepted',
        },
      ];

      // Try updating contact to see visit status
      const res = await request(app)
        .patch('/api/me/circle/tc-101')
        .set('x-mock-user-id', 'u-sen-1')
        .send({
          seeVisitStatus: true,
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('SENIOR_CONSENT_REQUIRED');
      expect(res.body.error.message).toMatch(/senior citizen's consent/i);
    });

    it('allows seeVisitStatus toggle when senior citizen has consented to visit sharing', async () => {
      const user = dataStore.getUserById('u-sen-1')!;
      user.consentShareVisitsWithFamily = true; // Senior granted consent
      user.emergencyContacts = [
        {
          id: 'tc-102',
          name: 'Sunil Rao',
          phone: '+91 98111 22334',
          relation: 'family',
          receiveSosAlerts: true,
          seeVisitStatus: false,
          inviteStatus: 'accepted',
        },
      ];

      const res = await request(app)
        .patch('/api/me/circle/tc-102')
        .set('x-mock-user-id', 'u-sen-1')
        .send({
          seeVisitStatus: true,
          receiveSosAlerts: false, // toggle SOS off
        });

      expect(res.status).toBe(200);
      expect(res.body.contact.seeVisitStatus).toBe(true);
      expect(res.body.contact.receiveSosAlerts).toBe(false);
    });

    it('allows removing a contact from trusted circle with updated count', async () => {
      const user = dataStore.getUserById('u-sen-1')!;
      user.emergencyContacts = [
        {
          id: 'tc-to-delete',
          name: 'Temporary Contact',
          phone: '+91 98111 00000',
          relation: 'friend',
        },
      ];

      const res = await request(app)
        .delete('/api/me/circle/tc-to-delete')
        .set('x-mock-user-id', 'u-sen-1');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.count).toBe(0);
      expect(user.emergencyContacts).toHaveLength(0);
    });
  });

  describe('3. SOS Alert Integration With Trusted Circle', () => {
    it('uses the circle as recipient list and notifies active SOS alert members', async () => {
      const user = dataStore.getUserById('u-sen-1')!;
      user.emergencyContacts = [
        {
          id: 'tc-sos-1',
          name: 'Vikram Devi (Family Member)',
          phone: '+91 98111 22334', // matches u-fam-1 in mock data
          relation: 'family',
          receiveSosAlerts: true,
        },
        {
          id: 'tc-sos-2',
          name: 'Ramesh (Neighbour)',
          phone: '+91 98222 55555',
          relation: 'neighbour',
          receiveSosAlerts: false, // opted out of SOS
        },
      ];

      const res = await request(app)
        .post('/api/sos')
        .set('x-mock-user-id', 'u-sen-1')
        .send({
          location: 'C-Scheme, Jaipur',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.circleAlertedCount).toBe(1); // only 1 recipient opted into SOS
      expect(res.body.circleRecipients).toHaveLength(1);
      expect(res.body.circleRecipients[0].name).toBe('Vikram Devi (Family Member)');
      expect(res.body.familyAlerted).toBe(true); // Family consent linking kept working
    });
  });

  describe('4. Admin Privacy Boundary (Count Only, Never Contact Details)', () => {
    it('returns trustedCircleCount to admin, and strips emergencyContacts details entirely', async () => {
      const user = dataStore.getUserById('u-sen-1')!;
      user.emergencyContacts = [
        {
          id: 'tc-secret-1',
          name: 'Private Relative',
          phone: '+91 99999 12345',
          relation: 'family',
        },
      ];

      const res = await request(app)
        .get('/api/admin/members')
        .set('x-mock-user-id', 'u-admin-1')
        .set('x-mock-role', 'unit_admin');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const sen1 = res.body.data.find((m: any) => m.id === 'u-sen-1');
      expect(sen1).toBeDefined();
      expect(sen1.trustedCircleCount).toBe(1);
      // Strict privacy check: contact details must never be sent
      expect(sen1.emergencyContacts).toBeUndefined();
      expect(JSON.stringify(res.body.data)).not.toContain('Private Relative');
      expect(JSON.stringify(res.body.data)).not.toContain('+91 99999 12345');
    });
  });
});

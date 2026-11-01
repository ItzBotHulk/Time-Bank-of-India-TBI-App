import request from 'supertest';
import { app } from '../src';
import { dataStore } from '../src/data/store';
import { VerificationService } from '../src/services/verificationService';
import { PinService } from '../src/services/pinService';
import { config } from '../src/config';

describe('Stage 12-1: Verification Foundation Backend Tests', () => {
  beforeEach(() => {
    dataStore.reset();
  });

  // ==========================================
  // 1. STATE MACHINE TRANSITIONS
  // ==========================================
  describe('1. Verification State Machine Transitions', () => {
    it('allows valid sequential transitions', () => {
      expect(() => {
        VerificationService.validateTransition('not_started', 'in_review');
        VerificationService.validateTransition('in_review', 'verified');
        VerificationService.validateTransition('in_review', 'needs_resubmission');
        VerificationService.validateTransition('in_review', 'rejected');
        VerificationService.validateTransition('needs_resubmission', 'in_review');
        VerificationService.validateTransition('needs_resubmission', 'verified');
        VerificationService.validateTransition('rejected', 'in_review');
      }).not.toThrow();
    });

    it('rejects invalid forward or backward jumps with clear errors', () => {
      // not_started cannot jump directly to needs_resubmission or rejected
      expect(() => {
        VerificationService.validateTransition('not_started', 'needs_resubmission');
      }).toThrow(/Cannot transition verification status from 'not_started' to 'needs_resubmission'/);

      expect(() => {
        VerificationService.validateTransition('not_started', 'rejected');
      }).toThrow(/Cannot transition verification status from 'not_started' to 'rejected'/);

      // verified is terminal in normal flow
      expect(() => {
        VerificationService.validateTransition('verified', 'needs_resubmission');
      }).toThrow(/Cannot transition verification status from 'verified' to 'needs_resubmission'/);

      expect(() => {
        VerificationService.validateTransition('verified', 'not_started');
      }).toThrow(/Cannot transition verification status from 'verified' to 'not_started'/);
    });
  });

  // ==========================================
  // 2. GATING RULES
  // ==========================================
  describe('2. Verification Gating Rules', () => {
    it('blocks unverified volunteer from accepting a request (code: VERIFICATION_REQUIRED)', async () => {
      // Ravi is unverified (status: needs_resubmission)
      const res = await request(app)
        .post('/requests/req-2/accept')
        .set('x-mock-user-id', 'u-vol-ravi')
        .set('x-mock-role', 'volunteer');

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VERIFICATION_REQUIRED');
      expect(res.body.error.message).toMatch(/Volunteer verification is required/);
    });

    it('allows verified volunteer (Riya) to accept a pending request', async () => {
      const res = await request(app)
        .post('/requests/req-2/accept')
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.request.status).toBe('matched');
      expect(res.body.visit.status).toBe('accepted');
    });

    it('marks request posted by unverified senior as awaiting_verification and hides it from volunteers', async () => {
      // Meena is senior with verification in_review (not verified)
      const postRes = await request(app)
        .post('/requests')
        .set('x-mock-user-id', 'u-sen-meena')
        .set('x-mock-role', 'senior')
        .send({
          service: 'company',
          date: 'Tomorrow',
          time: '3:00 PM',
          notes: 'Help reading letters',
          location: 'Bapu Nagar, Jaipur',
          seniorId: 'u-sen-meena',
        });

      expect(postRes.status).toBe(201);
      expect(postRes.body.success).toBe(true);
      expect(postRes.body.data.status).toBe('awaiting_verification');
      expect(postRes.body.data.awaitingVerification).toBe(true);

      const createdId = postRes.body.data.id;

      // Volunteer queries requests: awaiting_verification must be hidden
      const volGetRes = await request(app)
        .get('/requests')
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer');

      expect(volGetRes.status).toBe(200);
      const volunteerList = volGetRes.body.data;
      const foundInVolunteerList = volunteerList.find((r: any) => r.id === createdId);
      expect(foundInVolunteerList).toBeUndefined();

      // Senior queries their own requests: can see their request
      const senGetRes = await request(app)
        .get(`/requests?seniorId=u-sen-meena`)
        .set('x-mock-user-id', 'u-sen-meena')
        .set('x-mock-role', 'senior');

      expect(senGetRes.status).toBe(200);
      const seniorList = senGetRes.body.data;
      const foundInSeniorList = seniorList.find((r: any) => r.id === createdId);
      expect(foundInSeniorList).toBeDefined();
      expect(foundInSeniorList.status).toBe('awaiting_verification');
    });

    it('creates normal pending request when posted by a verified senior', async () => {
      // Asha Devi (u-sen-1) is verified
      const postRes = await request(app)
        .post('/requests')
        .set('x-mock-user-id', 'u-sen-1')
        .set('x-mock-role', 'senior')
        .send({
          service: 'errands',
          date: 'Friday',
          time: '11:00 AM',
          notes: 'Vegetable grocery pickup',
          location: 'Bapu Nagar, Jaipur',
          seniorId: 'u-sen-1',
        });

      expect(postRes.status).toBe(201);
      expect(postRes.body.data.status).toBe('pending');
      expect(postRes.body.data.awaitingVerification).toBe(false);
    });
  });

  // ==========================================
  // 3. UPLOAD VALIDATION
  // ==========================================
  describe('3. Upload & Manual Verification Validation', () => {
    it('rejects unsupported file mime types', async () => {
      const res = await request(app)
        .post('/verification/submit')
        .set('x-mock-user-id', 'u-vol-ravi')
        .set('x-mock-role', 'volunteer')
        .send({
          idType: 'voter_id',
          idLast4: '1234',
          documents: [
            {
              side: 'front',
              fileName: 'doc.exe',
              mimeType: 'application/x-msdownload',
              sizeBytes: 1024,
            },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/Unsupported file type/);
    });

    it('rejects files exceeding 5 MB limit', async () => {
      const res = await request(app)
        .post('/verification/submit')
        .set('x-mock-user-id', 'u-vol-ravi')
        .set('x-mock-role', 'volunteer')
        .send({
          idType: 'voter_id',
          idLast4: '1234',
          documents: [
            {
              side: 'front',
              fileName: 'large_photo.jpg',
              mimeType: 'image/jpeg',
              sizeBytes: 6 * 1024 * 1024, // 6 MB
            },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/exceeds maximum allowed size/);
    });

    it('rejects duplicate document sides (e.g. 2 front sides)', async () => {
      const res = await request(app)
        .post('/verification/submit')
        .set('x-mock-user-id', 'u-vol-ravi')
        .set('x-mock-role', 'volunteer')
        .send({
          idType: 'voter_id',
          idLast4: '1234',
          documents: [
            {
              side: 'front',
              fileName: 'photo1.jpg',
              mimeType: 'image/jpeg',
              sizeBytes: 1000,
            },
            {
              side: 'front',
              fileName: 'photo2.jpg',
              mimeType: 'image/jpeg',
              sizeBytes: 1000,
            },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/duplicate document sides/);
    });

    it('rejects invalid idLast4 format (must be exactly 4 digits)', async () => {
      const res = await request(app)
        .post('/verification/submit')
        .set('x-mock-user-id', 'u-vol-ravi')
        .set('x-mock-role', 'volunteer')
        .send({
          idType: 'voter_id',
          idLast4: '12345678', // Full ID sent instead of last 4 digits
          documents: [
            {
              side: 'front',
              fileName: 'voter.jpg',
              mimeType: 'image/jpeg',
              sizeBytes: 2000,
            },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/idLast4 must be exactly 4 numeric digits/);
    });

    it('accepts valid submission and moves status to in_review', async () => {
      const res = await request(app)
        .post('/verification/submit')
        .set('x-mock-user-id', 'u-vol-ravi')
        .set('x-mock-role', 'volunteer')
        .send({
          idType: 'voter_id',
          idLast4: '7890',
          documents: [
            {
              side: 'front',
              fileName: 'new_clear_voter.jpg',
              mimeType: 'image/jpeg',
              sizeBytes: 250000,
              fileData: 'data:image/jpeg;base64,sample...',
            },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('in_review');
      expect(res.body.data.method).toBe('manual_upload');
      expect(res.body.data.idLast4).toBe('7890');
      expect(res.body.data.documents.length).toBe(1);
    });
  });

  // ==========================================
  // 4. DOCUMENT ACCESS LOG & REVEAL
  // ==========================================
  describe('4. Document Reveal & Access Log Audit Trail', () => {
    it('rejects reveal without mandatory audit reason', async () => {
      const res = await request(app)
        .post('/admin/verification/ver-meena-1/document/doc-meena-front/reveal')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .send({}); // Missing reason

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/Audit reason is required/);
    });

    it('writes DocumentAccessLog when admin reveals document with reason', async () => {
      const revealRes = await request(app)
        .post('/admin/verification/ver-meena-1/document/doc-meena-front/reveal')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .send({ reason: 'Checking name spelling against member registration record' });

      expect(revealRes.status).toBe(200);
      expect(revealRes.body.success).toBe(true);
      expect(revealRes.body.accessLog).toBeDefined();
      expect(revealRes.body.accessLog.reason).toBe('Checking name spelling against member registration record');
      expect(revealRes.body.accessLog.adminId).toBe('u-adm-1');
      expect(revealRes.body.accessLog.docId).toBe('doc-meena-front');

      // Verify the log is retrievable in audit trail
      const logRes = await request(app)
        .get('/admin/verification/ver-meena-1/log')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin');

      expect(logRes.status).toBe(200);
      expect(logRes.body.accessLogs.length).toBeGreaterThanOrEqual(1);
      const foundLog = logRes.body.accessLogs.find((l: any) => l.docId === 'doc-meena-front');
      expect(foundLog).toBeDefined();
      expect(foundLog.reason).toBe('Checking name spelling against member registration record');
    });
  });

  // ==========================================
  // 5. PIN HASHING & LOCKOUT
  // ==========================================
  describe('5. Security PIN Hashing & Lockout Rules', () => {
    it('sets PIN with scrypt and random salt, never leaking plain PIN', async () => {
      const setRes = await request(app)
        .post('/auth/pin/set')
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer')
        .send({ pin: '4817' });

      expect(setRes.status).toBe(200);
      expect(setRes.body.success).toBe(true);
      expect(setRes.body.message).toBe('Security PIN set successfully');

      const user = dataStore.getUserById('u-vol-1');
      expect(user?.pinHash).toBeDefined();
      expect(user?.pinSalt).toBeDefined();
      // Ensure hash is not the plain pin
      expect(user?.pinHash).not.toBe('4817');

      // Profile query should NEVER return pinHash or pinSalt
      const meRes = await request(app)
        .get('/me')
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer');

      expect(meRes.body.user.pinHash).toBeUndefined();
      expect(meRes.body.user.pinSalt).toBeUndefined();
    });

    it('successfully logs in with valid phone and PIN', async () => {
      // Set PIN first
      PinService.setPin('u-vol-1', '1234');

      const loginRes = await request(app)
        .post('/auth/pin/login')
        .send({
          phone: '+91 98765 43210',
          pin: '1234',
        });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.success).toBe(true);
      expect(loginRes.body.token).toBeDefined();
      expect(loginRes.body.user.name).toBe('Riya Sharma');
      expect(loginRes.body.user.pinHash).toBeUndefined();
    });

    it('returns generic error on wrong PIN without leaking detail', async () => {
      PinService.setPin('u-vol-1', '1234');

      const failRes = await request(app)
        .post('/auth/pin/login')
        .send({
          phone: '+91 98765 43210',
          pin: '9999',
        });

      expect(failRes.status).toBe(401);
      expect(failRes.body.success).toBe(false);
      expect(failRes.body.error.message).toBe('Incorrect PIN or phone number not found');
    });

    it('locks out user after 5 failed attempts and blocks subsequent tries', async () => {
      PinService.setPin('u-vol-1', '1234');

      // 5 failed attempts
      for (let i = 0; i < 5; i++) {
        const res = await request(app)
          .post('/auth/pin/login')
          .send({
            phone: '+91 98765 43210',
            pin: '0000',
          });
        expect(res.status).toBe(401);
        expect(res.body.error.message).toBe('Incorrect PIN or phone number not found');
      }

      // Check that user is locked
      const user = dataStore.getUserById('u-vol-1');
      expect(user?.pinFailedCount).toBe(5);
      expect(user?.pinLockedUntil).toBeDefined();
      expect(new Date(user!.pinLockedUntil!).getTime()).toBeGreaterThan(Date.now());

      // 6th attempt with CORRECT PIN is blocked due to lockout
      const blockedRes = await request(app)
        .post('/auth/pin/login')
        .send({
          phone: '+91 98765 43210',
          pin: '1234', // Correct PIN!
        });

      expect(blockedRes.status).toBe(401);
      expect(blockedRes.body.error.message).toBe('Incorrect PIN or phone number not found');
    });
  });

  // ==========================================
  // 6. ROLE SWITCHING RULES
  // ==========================================
  describe('6. Role Switching Rules', () => {
    it('GET /me returns user roles array and activeRole', async () => {
      const res = await request(app)
        .get('/me')
        .set('x-mock-user-id', 'u-dual-1')
        .set('x-mock-role', 'senior');

      expect(res.status).toBe(200);
      expect(res.body.user.roles).toEqual(['senior', 'volunteer']);
      expect(res.body.user.activeRole).toBe('senior');
    });

    it('allows switching to a role that the user possesses', async () => {
      const switchRes = await request(app)
        .post('/me/active-role')
        .set('x-mock-user-id', 'u-dual-1')
        .send({ role: 'volunteer' });

      expect(switchRes.status).toBe(200);
      expect(switchRes.body.success).toBe(true);
      expect(switchRes.body.data.activeRole).toBe('volunteer');

      // Verify in dataStore
      const user = dataStore.getUserById('u-dual-1');
      expect(user?.activeRole).toBe('volunteer');
    });

    it('rejects switching to a role that the user does not possess', async () => {
      // u-vol-1 only has ['volunteer']
      const res = await request(app)
        .post('/me/active-role')
        .set('x-mock-user-id', 'u-vol-1')
        .send({ role: 'senior' });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/User does not possess role/);
    });

    it('strictly forbids setting an admin role as a mobile active role', async () => {
      const res = await request(app)
        .post('/me/active-role')
        .set('x-mock-user-id', 'u-dual-1')
        .send({ role: 'unit_admin' });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/Admin cannot be a mobile role/);
    });
  });

  // ==========================================
  // 7. UNIT SCOPING FOR ADMINS
  // ==========================================
  describe('7. Admin Unit Scoping Rules', () => {
    it('unit admin only sees verifications for users in their assigned unit', async () => {
      const res = await request(app)
        .get('/admin/verification')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const queue = res.body.data;
      // All records must belong to Jaipur unit
      for (const item of queue) {
        expect(item.user.unitId).toBe('unit-jaipur-1');
      }
      // Delhi verification must NOT be present
      const delhiRec = queue.find((r: any) => r.id === 'ver-delhi-1');
      expect(delhiRec).toBeUndefined();
    });

    it('blocks unit admin from revealing document belonging to another unit', async () => {
      // Jaipur admin trying to reveal Delhi record
      const res = await request(app)
        .post('/admin/verification/ver-delhi-1/document/doc-dummy/reveal')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1')
        .send({ reason: 'Unauthorized inspection' });

      expect(res.status).toBe(403);
      expect(res.body.error.message).toMatch(/Access denied.*unit/i);
    });

    it('blocks unit admin from making decisions on records from another unit', async () => {
      const res = await request(app)
        .post('/admin/verification/ver-delhi-1/decision')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1')
        .send({ decision: 'approve' });

      expect(res.status).toBe(403);
      expect(res.body.error.message).toMatch(/Access denied.*unit/i);
    });

    it('allows trust_admin to view records across all units', async () => {
      const res = await request(app)
        .get('/admin/verification')
        .set('x-mock-user-id', 'u-adm-trust')
        .set('x-mock-role', 'trust_admin');

      expect(res.status).toBe(200);
      const delhiRec = res.body.data.find((r: any) => r.id === 'ver-delhi-1');
      expect(delhiRec).toBeDefined();
    });
  });

  // ==========================================
  // 8. DIGILOCKER SIMULATION
  // ==========================================
  describe('8. DigiLocker Simulation', () => {
    it('returns mock consent payload labelled simulated without external network calls', async () => {
      const res = await request(app)
        .post('/verification/digilocker/start')
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer');

      expect(res.status).toBe(200);
      expect(res.body.simulated).toBe(true);
      expect(res.body.disclaimer).toMatch(/Simulated DigiLocker environment/);
      expect(res.body.consentPayload.sharedFields.maskedId).toBe('XXXX-XXXX-1234');
      expect(res.body.consentPayload.purpose).toBeDefined();
    });

    it('completes DigiLocker simulation and creates verified record with method digilocker_demo', async () => {
      const res = await request(app)
        .post('/verification/digilocker/complete')
        .set('x-mock-user-id', 'u-sen-meena')
        .set('x-mock-role', 'senior')
        .send({ idType: 'aadhaar', idLast4: '4321' });

      expect(res.status).toBe(200);
      expect(res.body.simulated).toBe(true);
      expect(res.body.data.method).toBe('digilocker_demo');
      expect(res.body.data.status).toBe('verified');
      expect(res.body.data.idLast4).toBe('4321');
    });
  });

  // ==========================================
  // 9. GEO PINCODE DIRECTORY
  // ==========================================
  describe('9. Pincode Geo Directory', () => {
    it('returns Jaipur localities and unit for 302015', async () => {
      const res = await request(app).get('/geo/pincode/302015');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.pincode).toBe('302015');
      expect(res.body.data.unit.id).toBe('unit-jaipur-1');
      expect(res.body.data.localities).toContain('Bapu Nagar');
      expect(res.body.data.mockNotice).toMatch(/Mock sample directory data/);
    });

    it('returns Delhi unit for 110017', async () => {
      const res = await request(app).get('/geo/pincode/110017');

      expect(res.status).toBe(200);
      expect(res.body.data.unit.id).toBe('unit-delhi-1');
      expect(res.body.data.localities).toContain('Hauz Khas');
    });

    it('rejects invalid pincode format (non 6-digit)', async () => {
      const res = await request(app).get('/geo/pincode/ABC');
      expect(res.status).toBe(400);
    });
  });

  // ==========================================
  // 10. ADMIN DECISION & SEED RESET
  // ==========================================
  describe('10. Admin Decisions & Demo Reset', () => {
    it('admin approves verification record and notifies applicant', async () => {
      const res = await request(app)
        .post('/admin/verification/ver-meena-1/decision')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .send({
          decision: 'approve',
          reason: 'All credentials verified against electoral roll',
          adminChecklist: {
            nameMatches: true,
            photoClear: true,
            notExpired: true,
            detailsLegible: true,
          },
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('verified');
      expect(res.body.data.decidedBy).toBe('u-adm-1');

      // Check notification
      const notifs = dataStore.getNotifications('u-sen-meena');
      const approvedNotif = notifs.find((n) => n.type === 'verification_approved');
      expect(approvedNotif).toBeDefined();
    });

    it('admin requests resubmission with required reason', async () => {
      const res = await request(app)
        .post('/admin/verification/ver-meena-1/decision')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .send({
          decision: 'request_resubmission',
          reason: 'Photo corner is cropped, please upload full image',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('needs_resubmission');
      expect(res.body.data.decisionReason).toBe('Photo corner is cropped, please upload full image');
    });

    it('admin rejection requires a non-empty reason', async () => {
      const res = await request(app)
        .post('/admin/verification/ver-meena-1/decision')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .send({
          decision: 'reject',
          // reason omitted
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/Reason is required/);
    });

    it('reset-demo endpoint restores exact seed state', async () => {
      // Modify state first
      dataStore.getUserById('u-sen-meena')!.status = 'suspended';

      const resetRes = await request(app).post('/admin/reset-demo');
      expect(resetRes.status).toBe(200);
      expect(resetRes.body.success).toBe(true);

      // Verify seed users
      const meena = dataStore.getUserById('u-sen-meena');
      expect(meena?.status).toBe('active');
      const meenaVer = dataStore.getVerificationByUserId('u-sen-meena');
      expect(meenaVer?.status).toBe('in_review');

      const raviVer = dataStore.getVerificationByUserId('u-vol-ravi');
      expect(raviVer?.status).toBe('needs_resubmission');

      const riyaVer = dataStore.getVerificationByUserId('u-vol-1');
      expect(riyaVer?.status).toBe('verified');

      const dualVer = dataStore.getVerificationByUserId('u-dual-1');
      expect(dualVer?.status).toBe('verified');
      expect(dualVer?.method).toBe('assisted_by_admin');
    });
  });
});

import request from 'supertest';
import { app } from '../src/index';
import { dataStore } from '../src/data/store';
import { VisitFlowService, VISIT_FLOW_CONFIG } from '../src/services/visitFlowService';
import { Visit } from '../src/models/types';

describe('Stage 8C-1: Visit Flow Logic, State Machine & Backend Stubs', () => {
  beforeEach(() => {
    dataStore.reset();
  });

  // ========================================================
  // 1. STATE MACHINE TRANSITIONS (VALID & INVALID)
  // ========================================================
  describe('1. Visit State Machine Transitions', () => {
    it('allows valid sequential flow: accepted -> on_the_way -> arrived -> in_progress -> completed', () => {
      // Setup mock visit in 'accepted'
      const visit = dataStore.createVisit({
        id: 'vis-test-seq',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'accepted',
        durationMinutes: 0,
      });

      // 1. accepted -> on_the_way
      expect(VisitFlowService.canTransition(visit.status, 'on_the_way')).toBe(true);
      const onTheWay = VisitFlowService.startRoute(visit.id);
      expect(onTheWay.status).toBe('on_the_way');
      expect(onTheWay.startedRouteAt).toBeDefined();

      // 2. on_the_way -> arrived
      expect(VisitFlowService.canTransition(onTheWay.status, 'arrived')).toBe(true);
      const arrived = VisitFlowService.arrive(visit.id);
      expect(arrived.status).toBe('arrived');
      expect(arrived.arrivedAt).toBeDefined();
      expect(arrived.checkInCode).toBeDefined();

      // 3. arrived -> in_progress (via OTP verification)
      expect(VisitFlowService.canTransition(arrived.status, 'in_progress')).toBe(true);
      const verified = VisitFlowService.verifyOtp(visit.id, arrived.checkInCode!);
      expect(verified.visit.status).toBe('in_progress');
      expect(verified.visit.checkInAt).toBeDefined();

      // 4. in_progress -> completed (via checkout)
      expect(VisitFlowService.canTransition(verified.visit.status, 'completed')).toBe(true);
      const completed = dataStore.updateVisit(visit.id, {
        status: 'completed',
        checkOutAt: new Date().toISOString(),
      });
      expect(completed?.status).toBe('completed');
    });

    it('accepts request, transitions visit to accepted, and populates exactAddress and approximateArea', () => {
      const visit = VisitFlowService.accept('req-2', 'u-vol-1');
      expect(visit.status).toBe('accepted');
      expect(visit.volunteerId).toBe('u-vol-1');
      expect(visit.exactAddress).toBe('Room 204, OPD Block, SMS Hospital, JLN Marg, Jaipur');
      expect(visit.approximateArea).toBe('SMS Hospital, Jaipur');
    });

    it('rejects invalid forward/backward jumps with clear error messages', () => {
      const visit = dataStore.createVisit({
        id: 'vis-test-invalid',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'accepted',
        durationMinutes: 0,
      });

      // Cannot jump from accepted directly to arrived
      expect(VisitFlowService.canTransition('accepted', 'arrived')).toBe(false);
      expect(() => VisitFlowService.arrive(visit.id)).toThrow(/Invalid state transition/);

      // Cannot jump from accepted directly to in_progress
      expect(VisitFlowService.canTransition('accepted', 'in_progress')).toBe(false);
      expect(() => VisitFlowService.verifyOtp(visit.id, '4817')).toThrow(/Invalid state transition/);

      // Cannot jump from accepted directly to completed
      expect(VisitFlowService.canTransition('accepted', 'completed')).toBe(false);
      expect(() => VisitFlowService.assertCanTransition('accepted', 'completed')).toThrow(/Invalid state transition/);

      // Cannot transition out of completed (terminal state)
      expect(VisitFlowService.canTransition('completed', 'on_the_way')).toBe(false);
      expect(() => VisitFlowService.assertCanTransition('completed', 'on_the_way')).toThrow(/terminal state/);

      // Cannot transition out of cancelled (terminal state)
      expect(VisitFlowService.canTransition('cancelled', 'on_the_way')).toBe(false);
      expect(() => VisitFlowService.assertCanTransition('cancelled', 'on_the_way')).toThrow(/terminal state/);
    });

    it('allows cancellation ONLY before in_progress (accepted, on_the_way, arrived)', () => {
      // 1. Cancel from accepted
      const v1 = dataStore.createVisit({
        id: 'vis-cancel-1',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'accepted',
        durationMinutes: 0,
      });
      const c1 = VisitFlowService.cancel(v1.id, 'Senior rescheduled');
      expect(c1.status).toBe('cancelled');
      expect(c1.cancelReason).toBe('Senior rescheduled');

      // 2. Cancel from on_the_way
      const v2 = dataStore.createVisit({
        id: 'vis-cancel-2',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'on_the_way',
        durationMinutes: 0,
      });
      const c2 = VisitFlowService.cancel(v2.id, 'Traffic emergency');
      expect(c2.status).toBe('cancelled');

      // 3. Cancel from arrived
      const v3 = dataStore.createVisit({
        id: 'vis-cancel-3',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'arrived',
        durationMinutes: 0,
      });
      const c3 = VisitFlowService.cancel(v3.id, 'Senior unavailable');
      expect(c3.status).toBe('cancelled');

      // 4. CANNOT cancel once in_progress
      const v4 = dataStore.createVisit({
        id: 'vis-cancel-4',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'in_progress',
        durationMinutes: 0,
        checkInAt: new Date().toISOString(),
      });
      expect(() => VisitFlowService.cancel(v4.id)).toThrow(/Cannot cancel visit once in progress/);

      // 5. CANNOT cancel completed visit
      const v5 = dataStore.createVisit({
        id: 'vis-cancel-5',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'completed',
        durationMinutes: 60,
        checkInAt: new Date().toISOString(),
        checkOutAt: new Date().toISOString(),
      });
      expect(() => VisitFlowService.cancel(v5.id)).toThrow(/Cannot transition from completed/);
    });
  });

  // ========================================================
  // 2. OTP RULES (EXPIRY, SINGLE USE, LOCKOUT, RESEND)
  // ========================================================
  describe('2. Check-In OTP Rules', () => {
    it('generates a per-visit OTP with valid expiration window', () => {
      const visit = dataStore.createVisit({
        id: 'vis-otp-1',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'arrived',
        durationMinutes: 0,
      });

      const { otp, expiresAt } = VisitFlowService.generateOtp(visit.id);
      expect(otp).toBeDefined();
      expect(otp.length).toBe(VISIT_FLOW_CONFIG.otpLength);

      const expiryMs = new Date(expiresAt).getTime() - Date.now();
      const expectedMinutes = Math.round(expiryMs / 60000);
      expect(expectedMinutes).toBe(VISIT_FLOW_CONFIG.otpExpiryMinutes);
    });

    it('rejects verification if OTP has expired', () => {
      const visit = dataStore.createVisit({
        id: 'vis-otp-exp',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'arrived',
        durationMinutes: 0,
        checkInCode: '4817',
        // Expired 5 minutes ago
        otpExpiresAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        otpAttempts: 0,
        otpLocked: false,
      });

      expect(() => VisitFlowService.verifyOtp(visit.id, '4817')).toThrow(/OTP has expired/);
    });

    it('enforces single-use: consumed OTP cannot be verified again', () => {
      const visit = dataStore.createVisit({
        id: 'vis-otp-single',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'arrived',
        durationMinutes: 0,
        checkInCode: '4817',
        otpExpiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        otpAttempts: 0,
        otpLocked: false,
      });

      // First verification succeeds and consumes OTP
      const res = VisitFlowService.verifyOtp(visit.id, '4817');
      expect(res.success).toBe(true);
      expect(res.visit.checkInCode).toBeUndefined();

      // Second verification attempt fails
      expect(() => VisitFlowService.verifyOtp(visit.id, '4817')).toThrow();
    });

    it('locks after N wrong attempts and blocks subsequent tries', () => {
      const visit = dataStore.createVisit({
        id: 'vis-otp-lock',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'arrived',
        durationMinutes: 0,
        checkInCode: '4817',
        otpExpiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        otpAttempts: 0,
        otpLocked: false,
      });

      // Attempt 1: wrong code
      expect(() => VisitFlowService.verifyOtp(visit.id, '0000')).toThrow(/2 attempt\(s\) remaining/);
      expect(dataStore.getVisitById(visit.id)?.otpAttempts).toBe(1);

      // Attempt 2: wrong code
      expect(() => VisitFlowService.verifyOtp(visit.id, '1111')).toThrow(/1 attempt\(s\) remaining/);
      expect(dataStore.getVisitById(visit.id)?.otpAttempts).toBe(2);

      // Attempt 3: wrong code -> triggers lockout
      expect(() => VisitFlowService.verifyOtp(visit.id, '2222')).toThrow(/Maximum 3 attempts exceeded/);
      expect(dataStore.getVisitById(visit.id)?.otpLocked).toBe(true);

      // Subsequent attempt with even the CORRECT code is blocked by lockout
      expect(() => VisitFlowService.verifyOtp(visit.id, '4817')).toThrow(/OTP is locked due to 3 failed attempts/);
    });

    it('resending OTP invalidates the old code, unlocks, and resets attempts', () => {
      const visit = dataStore.createVisit({
        id: 'vis-otp-resend',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'arrived',
        durationMinutes: 0,
        checkInCode: '4817',
        otpExpiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        otpAttempts: 3,
        otpLocked: true,
      });

      // Resend OTP
      const fresh = VisitFlowService.generateOtp(visit.id);
      expect(fresh.otp).toBeDefined();

      const updated = dataStore.getVisitById(visit.id)!;
      expect(updated.otpLocked).toBe(false);
      expect(updated.otpAttempts).toBe(0);
      expect(new Date(updated.otpExpiresAt!).getTime()).toBeGreaterThan(Date.now());
    });
  });

  // ========================================================
  // 3. START TIMESTAMP & RESTART SURVIVAL (ELAPSED TIME)
  // ========================================================
  describe('3. Restart-Resilient Elapsed Time Computation', () => {
    it('records check-in time at the exact moment of OTP verification', () => {
      const visit = dataStore.createVisit({
        id: 'vis-moment',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'arrived',
        durationMinutes: 0,
        checkInCode: '4817',
        otpExpiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      });

      const before = Date.now();
      const res = VisitFlowService.verifyOtp(visit.id, '4817');
      const after = Date.now();

      expect(res.visit.checkInAt).toBeDefined();
      const checkInMs = new Date(res.visit.checkInAt!).getTime();
      expect(checkInMs).toBeGreaterThanOrEqual(before);
      expect(checkInMs).toBeLessThanOrEqual(after);
    });

    it('computes elapsed time correctly after simulated app/server restart without tick counting', () => {
      // 15 minutes ago = 900 seconds
      const simulatedStartTime = new Date(Date.now() - 15 * 60 * 1000).toISOString();

      // Simulate a restart: a brand new visit object hydrated from persistence
      const persistedVisit: Partial<Visit> = {
        id: 'vis-restart',
        status: 'in_progress',
        checkInAt: simulatedStartTime,
      };

      // Query elapsed time: must compute ~900s dynamically from timestamp
      const elapsed = VisitFlowService.getElapsedTime(persistedVisit);
      expect(elapsed).toBeGreaterThanOrEqual(899);
      expect(elapsed).toBeLessThanOrEqual(905);
    });
  });

  // ========================================================
  // 4. BACKEND STUBS & ROLE-BASED ACCESS CONTROL
  // ========================================================
  describe('4. Backend API Role Checks for Visit Endpoints', () => {
    beforeEach(() => {
      dataStore.createVisit({
        id: 'vis-api-1',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        seniorName: 'Asha Devi',
        status: 'on_the_way',
        durationMinutes: 0,
        checkInCode: '4817',
        otpExpiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      });
    });

    it('POST /visits/:id/start-route transitions accepted visit to on_the_way for volunteer', async () => {
      // Create visit in accepted status
      dataStore.createVisit({
        id: 'vis-start-route-api',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        seniorName: 'Asha Devi',
        status: 'accepted',
        durationMinutes: 0,
      });

      const res = await request(app)
        .post('/visits/vis-start-route-api/start-route')
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('on_the_way');
    });

    it('POST /visits/:id/arrive transitions visit and generates OTP for volunteer', async () => {
      const res = await request(app)
        .post('/visits/vis-api-1/arrive')
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('arrived');
      expect(res.body.mockNotice).toContain('Demo simulated arrival');
    });

    it('POST /visits/:id/arrive rejects unauthorized roles with 403 Forbidden', async () => {
      const res = await request(app)
        .post('/visits/vis-api-1/arrive')
        .set('x-mock-user-id', 'u-sen-1')
        .set('x-mock-role', 'senior');

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('Access denied');
    });

    it('GET /visits/:id/otp rejects volunteer role (volunteers cannot read OTP)', async () => {
      const res = await request(app)
        .get('/visits/vis-api-1/otp')
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer');

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('Volunteers cannot read the senior check-in OTP');
    });

    it('GET /visits/:id/otp allows senior citizen role to access their own OTP', async () => {
      const res = await request(app)
        .get('/visits/vis-api-1/otp')
        .set('x-mock-user-id', 'u-sen-1')
        .set('x-mock-role', 'senior');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.otp).toBeDefined();
      expect(res.body.mockNotice).toContain('Demo OTP');
    });

    it('GET /visits/:id/otp allows consenting family member to access OTP', async () => {
      const res = await request(app)
        .get('/visits/vis-api-1/otp')
        .set('x-mock-user-id', 'u-fam-1')
        .set('x-mock-role', 'family');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.otp).toBeDefined();
    });

    it('POST /visits/:id/verify-otp allows volunteer to submit OTP and transition to in_progress', async () => {
      // First put visit in arrived status
      VisitFlowService.arrive('vis-api-1');

      const res = await request(app)
        .post('/visits/vis-api-1/verify-otp')
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer')
        .send({ otp: '4817' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('in_progress');
      expect(res.body.checkInAt).toBeDefined();
    });

    it('POST /visits/:id/cancel allows cancellation before in_progress', async () => {
      const res = await request(app)
        .post('/visits/vis-api-1/cancel')
        .set('x-mock-user-id', 'u-sen-1')
        .set('x-mock-role', 'senior')
        .send({ reason: 'Feeling unwell today' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('cancelled');
      expect(res.body.data.cancelReason).toBe('Feeling unwell today');
    });

    it('POST /visits/:id/checkout rejects senior and family roles with 403 Forbidden', async () => {
      // Setup active in-progress visit
      dataStore.createVisit({
        id: 'vis-checkout-role-test',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'in_progress',
        durationMinutes: 60,
      });

      // Senior attempt
      const seniorRes = await request(app)
        .post('/visits/vis-checkout-role-test/checkout')
        .set('x-mock-user-id', 'u-sen-1')
        .set('x-mock-role', 'senior')
        .send({ notes: 'Senior trying to check out', durationMinutes: 60 });

      expect(seniorRes.status).toBe(403);
      expect(seniorRes.body.success).toBe(false);

      // Family attempt
      const familyRes = await request(app)
        .post('/visits/vis-checkout-role-test/checkout')
        .set('x-mock-user-id', 'u-fam-1')
        .set('x-mock-role', 'family')
        .send({ notes: 'Family member trying to check out', durationMinutes: 60 });

      expect(familyRes.status).toBe(403);
      expect(familyRes.body.success).toBe(false);
    });
  });

  // ========================================================
  // 6. STAGE 8C-3: VISIT REFERENCE CODE VERIFICATION
  // ========================================================
  describe('6. Stage 8C-3: Visit Reference Code Verification', () => {
    it('verifies matching visit reference code case-insensitively and ignores surrounding whitespace', () => {
      const visit = {
        id: 'vis-ref-1',
        visitCode: 'TBI-4821',
      };

      expect(VisitFlowService.verifyVisitReferenceCode(visit as any, 'TBI-4821')).toBe(true);
      expect(VisitFlowService.verifyVisitReferenceCode(visit as any, 'tbi-4821')).toBe(true);
      expect(VisitFlowService.verifyVisitReferenceCode(visit as any, '  tbi-4821  ')).toBe(true);
    });

    it('falls back to VISIT_FLOW_CONFIG.defaultVisitCode if visit has no custom code', () => {
      const visitWithoutCode = {
        id: 'vis-ref-2',
      };

      expect(VisitFlowService.verifyVisitReferenceCode(visitWithoutCode as any, 'TBI-4821')).toBe(true);
      expect(VisitFlowService.verifyVisitReferenceCode(visitWithoutCode as any, 'tbi-4821')).toBe(true);
    });

    it('rejects incorrect visit reference code with a clear error message', () => {
      const visit = {
        id: 'vis-ref-3',
        visitCode: 'TBI-9999',
      };

      expect(() => VisitFlowService.verifyVisitReferenceCode(visit as any, 'TBI-4821')).toThrow(
        /Invalid visit code 'TBI-4821'/
      );
      expect(() => VisitFlowService.verifyVisitReferenceCode(visit as any, 'WRONG-CODE')).toThrow(
        /Invalid visit code 'WRONG-CODE'/
      );
    });
  });

  // ========================================================
  // 7. STAGE 8C-4: SENIOR/FAMILY OTP ACCESS & DASHBOARD SYNC
  // ========================================================
  describe('7. Stage 8C-4: Senior/Family OTP Access & Dashboard Sync', () => {
    it('GET /visits/:id/otp blocks family member when senior has revoked DPDP consent', async () => {
      // Create senior with revoked consent
      const senior = dataStore.addUser({
        id: 'u-sen-no-consent',
        name: 'Kamla Devi',
        phone: '+91 98111 88888',
        role: 'senior',
        language: 'hi',
        unitId: 'unit-jaipur-1',
        status: 'active',
        consentShareVisitsWithFamily: false, // Explicitly revoked
        emergencyContacts: [],
      });

      const visit = dataStore.createVisit({
        id: 'vis-no-consent-1',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: senior.id,
        status: 'arrived',
        checkInCode: '4817',
        durationMinutes: 0,
      });

      // Family member tries to access OTP
      const res = await request(app)
        .get(`/visits/${visit.id}/otp`)
        .set('x-mock-user-id', 'u-fam-1')
        .set('x-mock-role', 'family');

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('Senior citizen has not consented to share OTP with family members');
    });

    it('volunteer cancellation dispatches mock notification to senior and returns request to pending', () => {
      const visit = dataStore.createVisit({
        id: 'vis-cancel-notif-1',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'on_the_way',
        durationMinutes: 0,
      });

      const cancelled = VisitFlowService.cancel(visit.id, 'Puncture on route');
      expect(cancelled.status).toBe('cancelled');

      // 1. Verify associated request is returned to pending
      const req = dataStore.getRequestById('req-1');
      expect(req?.status).toBe('pending');
      expect(req?.volunteerId).toBeUndefined();

      // 2. Verify senior received the cancellation notification
      const seniorNotifs = dataStore.getNotifications('u-sen-1');
      const cancelNotif = seniorNotifs.find((n) => n.title === 'Volunteer Rescheduled');
      expect(cancelNotif).toBeDefined();
      expect(cancelNotif?.body).toContain('Volunteer was unable to attend');
    });

    it('confirms wallet balance and admin summary hoursServed stay in exact agreement after visit checkout', async () => {
      const initialAdmin = dataStore.getAdminSummary('unit-jaipur-1');
      const initialWallet = dataStore.calculateUserBalance('u-vol-1');

      // Complete a 2-hour (120 minute) visit for volunteer
      const visit = dataStore.createVisit({
        id: 'vis-sync-ledger-1',
        requestId: 'req-1',
        volunteerId: 'u-vol-1',
        seniorId: 'u-sen-1',
        status: 'in_progress',
        checkInAt: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
        durationMinutes: 120,
      });

      const res = await request(app)
        .post(`/visits/${visit.id}/checkout`)
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer')
        .send({ notes: 'Tea and poetry session', rating: 5, durationMinutes: 120 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.visit.status).toBe('completed');

      // 1. Check volunteer wallet increased by 2 credits
      const updatedWallet = dataStore.calculateUserBalance('u-vol-1');
      expect(updatedWallet.balance).toBe(initialWallet.balance + 2);
      expect(updatedWallet.earned).toBe(initialWallet.earned + 2);

      // 2. Check admin dashboard increased by 2 hours served
      const updatedAdmin = dataStore.getAdminSummary('unit-jaipur-1');
      expect(updatedAdmin.hoursServed).toBe(initialAdmin.hoursServed + 2);
      expect(updatedAdmin.visitsThisMonth).toBe(initialAdmin.visitsThisMonth + 1);

      // Wallet and admin ledger agree
      expect(updatedAdmin.hoursServed - initialAdmin.hoursServed).toBe(
        updatedWallet.earned - initialWallet.earned
      );
    });
  });
});



import request from 'supertest';
import { app } from '../src/index';
import { dataStore } from '../src/data/store';
import { LiveLocationService } from '../src/services/liveLocationService';

describe('Stage 14: Live Visits, Volunteer Location & Privacy Protection', () => {
  beforeEach(() => {
    dataStore.reset();
    LiveLocationService.resetDemo();
  });

  describe('1. GET /admin/live-visits & Privacy Enforcement', () => {
    it('scopes visits by unit: Jaipur admin sees Jaipur visits only, not Delhi visits', async () => {
      const res = await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.simulated).toBe(true);
      expect(Array.isArray(res.body.visits)).toBe(true);

      const visits = res.body.visits;
      const visitIds = visits.map((v: any) => v.visitId);

      // Jaipur visits present
      expect(visitIds).toContain('vis-live-1');
      expect(visitIds).toContain('vis-live-sos');
      expect(visitIds).toContain('vis-live-lost');

      // Delhi visit NOT visible to Jaipur admin
      expect(visitIds).not.toContain('vis-live-delhi');

      // All returned visits belong to Jaipur
      visits.forEach((v: any) => {
        expect(v.unitId).toBe('unit-jaipur-1');
      });
    });

    it('allows Trust Admin to see visits across all units (Jaipur and Delhi)', async () => {
      const res = await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-trust')
        .set('x-mock-role', 'trust_admin');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const visitIds = res.body.visits.map((v: any) => v.visitId);
      expect(visitIds).toContain('vis-live-1');
      expect(visitIds).toContain('vis-live-delhi');
    });

    it('enforces privacy: masks names to First + last initial and suppresses exact address', async () => {
      const res = await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      expect(res.status).toBe(200);
      const live1 = res.body.visits.find((v: any) => v.visitId === 'vis-live-1');
      expect(live1).toBeDefined();

      // Volunteer name masked (Riya Sharma -> Riya S.)
      expect(live1.volunteerName).toBe('Riya S.');

      // Senior name masked (Asha Devi -> Asha D.)
      expect(live1.seniorDisplayName).toBe('Asha D.');

      // Exact address is strictly NOT exposed in response payload
      expect(live1.exactAddress).toBeUndefined();

      // Only approximateArea is exposed
      expect(live1.approximateArea).toBe('Bapu Nagar, Jaipur');

      // Coordinates rounded to 4 decimals
      if (live1.currentLocation) {
        expect(live1.currentLocation.lat.toString().split('.')[1]?.length || 0).toBeLessThanOrEqual(4);
        expect(live1.currentLocation.lng.toString().split('.')[1]?.length || 0).toBeLessThanOrEqual(4);
      }
      if (live1.destinationLat !== undefined) {
        expect(live1.destinationLat.toString().split('.')[1]?.length || 0).toBeLessThanOrEqual(4);
      }
    });

    it('flags SOS alert and signal lost states correctly', async () => {
      const res = await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      expect(res.status).toBe(200);
      const sosVisit = res.body.visits.find((v: any) => v.visitId === 'vis-live-sos');
      const lostVisit = res.body.visits.find((v: any) => v.visitId === 'vis-live-lost');
      const normalVisit = res.body.visits.find((v: any) => v.visitId === 'vis-live-1');

      expect(sosVisit.sos).toBe(true);
      expect(lostVisit.signalLost).toBe(true);
      expect(normalVisit.signalLost).toBe(false);
      expect(normalVisit.sos).toBe(false);
    });

    it('records an audit access log entry when admin views live map', async () => {
      await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      const logRes = await request(app)
        .get('/admin/live-visits/log')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      expect(logRes.status).toBe(200);
      expect(logRes.body.success).toBe(true);
      expect(Array.isArray(logRes.body.logs)).toBe(true);

      const viewLog = logRes.body.logs.find((l: any) => l.action === 'view_live_map');
      expect(viewLog).toBeDefined();
      expect(viewLog.adminUnitId).toBe('unit-jaipur-1');
    });
  });

  describe('2. POST /visits/:id/location & Rate Limiting', () => {
    it('accepts location updates from assigned volunteer and rounds to 4 decimals', async () => {
      // Clear previous rate timer for vis-live-1 by waiting or calling on fresh visit
      const res = await request(app)
        .post('/visits/vis-live-1/location')
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer')
        .send({
          lat: 26.8921567, // > 4 decimals
          lng: 75.8148999, // > 4 decimals
          source: 'device',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.location.lat).toBe(26.8922);
      expect(res.body.location.lng).toBe(75.8149);
      expect(res.body.location.source).toBe('device');
    });

    it('enforces rate limit: rejects immediate subsequent location update with 429', async () => {
      // First update
      const res1 = await request(app)
        .post('/visits/vis-live-1/location')
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer')
        .send({
          lat: 26.8920,
          lng: 75.8150,
          source: 'simulated',
        });

      expect(res1.status).toBe(200);

      // Second immediate update within 2000ms window
      const res2 = await request(app)
        .post('/visits/vis-live-1/location')
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer')
        .send({
          lat: 26.8921,
          lng: 75.8151,
          source: 'simulated',
        });

      expect(res2.status).toBe(429);
      expect(res2.body.success).toBe(false);
      expect(res2.body.error).toContain('Rate limit exceeded');
    });

    it('rejects location updates for non-active visits (e.g. completed visit)', async () => {
      const res = await request(app)
        .post('/visits/vis-2/location') // vis-2 is completed
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer')
        .send({
          lat: 26.8920,
          lng: 75.8150,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('only active');
    });

    it('rejects location updates from an unassigned volunteer', async () => {
      const res = await request(app)
        .post('/visits/vis-live-1/location')
        .set('x-mock-user-id', 'u-vol-2') // assigned is u-vol-1
        .set('x-mock-role', 'volunteer')
        .send({
          lat: 26.8920,
          lng: 75.8150,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('Unauthorized');
    });
  });

  describe('3. Ephemeral Cleanup on Visit Lifecycle End', () => {
    it('deletes live location from memory upon checkout', async () => {
      // Confirm location exists initially
      let adminRes = await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      expect(adminRes.body.visits.some((v: any) => v.visitId === 'vis-live-1')).toBe(true);

      // Perform checkout
      const checkoutRes = await request(app)
        .post('/visits/vis-live-1/checkout')
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer')
        .send({
          durationMinutes: 60,
          notes: 'Finished visit successfully',
        });

      expect(checkoutRes.status).toBe(200);

      // Live visits should no longer include vis-live-1
      adminRes = await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      expect(adminRes.body.visits.some((v: any) => v.visitId === 'vis-live-1')).toBe(false);
    });

    it('deletes live location from memory upon cancellation', async () => {
      // Cancel on_the_way visit
      const cancelRes = await request(app)
        .post('/visits/vis-live-sos/cancel')
        .set('x-mock-user-id', 'u-vol-2')
        .set('x-mock-role', 'volunteer')
        .send({
          reason: 'Emergency escort cancelled by senior family',
        });

      expect(cancelRes.status).toBe(200);

      // Live visits should no longer include vis-live-sos
      const adminRes = await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      expect(adminRes.body.visits.some((v: any) => v.visitId === 'vis-live-sos')).toBe(false);
    });
  });

  describe('4. Check-in Nudge & Access Logs', () => {
    it('sends check-in nudge notification to volunteer and records audit log', async () => {
      const nudgeRes = await request(app)
        .post('/admin/live-visits/vis-live-1/nudge')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      expect(nudgeRes.status).toBe(200);
      expect(nudgeRes.body.success).toBe(true);

      // Check volunteer notifications
      const notifs = dataStore.getNotifications('u-vol-1');
      const nudgeNotif = notifs.find((n) => n.type === 'checkin_nudge');
      expect(nudgeNotif).toBeDefined();

      // Check access logs
      const logRes = await request(app)
        .get('/admin/live-visits/log')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      const nudgeLog = logRes.body.logs.find(
        (l: any) => l.action === 'send_checkin_nudge' && l.visitId === 'vis-live-1'
      );
      expect(nudgeLog).toBeDefined();
      expect(nudgeLog.volunteerId).toBe('u-vol-1');
    });
  });

  describe('5. Live Demo Full Lifecycle (Accept -> On The Way -> Move Pin -> Arrive -> In Progress -> Checkout / Cancel -> Pin Disappears)', () => {
    it('executes full end-to-end lifecycle with live map pin appearances and departures', async () => {
      // Step 1: Accept a pending request (req-2)
      const acceptRes = await request(app)
        .post('/requests/req-2/accept')
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer');

      expect(acceptRes.status).toBe(200);
      const visitId = acceptRes.body.visit.id;
      expect(visitId).toBeDefined();

      // At 'accepted' stage, visit is NOT yet active on live radar map
      let adminMapRes = await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      expect(adminMapRes.status).toBe(200);
      expect(adminMapRes.body.visits.some((v: any) => v.visitId === visitId)).toBe(false);

      // Step 2: Volunteer starts route (transitions to on_the_way)
      const startRes = await request(app)
        .post(`/visits/${visitId}/start-route`)
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer');

      expect(startRes.status).toBe(200);
      const startData = startRes.body.data || startRes.body;
      expect(startData.status).toBe('on_the_way');

      // Now pin appears on live map with initial volunteer coordinates
      adminMapRes = await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      const livePin1 = adminMapRes.body.visits.find((v: any) => v.visitId === visitId);
      expect(livePin1).toBeDefined();
      expect(livePin1.status).toBe('on_the_way');
      expect(livePin1.currentLocation).toBeDefined();
      expect(livePin1.currentLocation.lat).toBe(26.9124);
      expect(livePin1.currentLocation.lng).toBe(75.7873);

      // Step 3: Volunteer moves along route (POST /visits/:id/location)
      // Wait to respect rate limiting window (> 2000ms) or update directly
      await new Promise((resolve) => setTimeout(resolve, 2100));

      const moveRes = await request(app)
        .post(`/visits/${visitId}/location`)
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer')
        .send({
          lat: 26.9021,
          lng: 75.8015,
          source: 'simulated',
        });

      expect(moveRes.status).toBe(200);
      expect(moveRes.body.location.lat).toBe(26.9021);
      expect(moveRes.body.location.lng).toBe(75.8015);

      // Verify pin updated position on admin map
      adminMapRes = await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      const livePinMoved = adminMapRes.body.visits.find((v: any) => v.visitId === visitId);
      expect(livePinMoved.currentLocation.lat).toBe(26.9021);
      expect(livePinMoved.currentLocation.lng).toBe(75.8015);

      // Step 4: Volunteer arrives at senior premises
      const arriveRes = await request(app)
        .post(`/visits/${visitId}/arrive`)
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer');

      expect(arriveRes.status).toBe(200);
      const arriveData = arriveRes.body.data || arriveRes.body;
      expect(arriveData.status).toBe('arrived');
      expect(arriveData.checkInCode).toBeDefined();

      // Check pin updated on live map to arrived
      adminMapRes = await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      const livePinArrived = adminMapRes.body.visits.find((v: any) => v.visitId === visitId);
      expect(livePinArrived.status).toBe('arrived');

      // Step 5: Verify Check-in OTP (transition to in_progress)
      const otp = arriveData.checkInCode;
      const verifyRes = await request(app)
        .post(`/visits/${visitId}/verify-otp`)
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer')
        .send({ otp });

      expect(verifyRes.status).toBe(200);
      const verifyData = verifyRes.body.data || verifyRes.body;
      expect(verifyData.status).toBe('in_progress');

      // Admin map shows in_progress
      adminMapRes = await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      const livePinProgress = adminMapRes.body.visits.find((v: any) => v.visitId === visitId);
      expect(livePinProgress.status).toBe('in_progress');

      // Step 6: Checkout ends visit -> pin disappears completely
      const checkoutRes = await request(app)
        .post(`/visits/${visitId}/checkout`)
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer')
        .send({
          durationMinutes: 45,
          notes: 'Accompanied senior for clinic checkup',
        });

      expect(checkoutRes.status).toBe(200);

      // Verify pin disappeared from admin map
      adminMapRes = await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      expect(adminMapRes.body.visits.some((v: any) => v.visitId === visitId)).toBe(false);
    });

    it('removes pin immediately if on_the_way visit is cancelled', async () => {
      // Accept req-4 (pending request)
      const acceptRes = await request(app)
        .post('/requests/req-4/accept')
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer');

      expect(acceptRes.status).toBe(200);
      const visitId = acceptRes.body.visit.id;

      // Start route
      await request(app)
        .post(`/visits/${visitId}/start-route`)
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer');

      // Confirm visible on map
      let adminMapRes = await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      expect(adminMapRes.body.visits.some((v: any) => v.visitId === visitId)).toBe(true);

      // Volunteer cancels before in_progress
      const cancelRes = await request(app)
        .post(`/visits/${visitId}/cancel`)
        .set('x-mock-user-id', 'u-vol-1')
        .set('x-mock-role', 'volunteer')
        .send({ reason: 'Flat tyre on vehicle' });

      expect(cancelRes.status).toBe(200);

      // Live visits should immediately remove cancelled visit pin
      adminMapRes = await request(app)
        .get('/admin/live-visits')
        .set('x-mock-user-id', 'u-adm-1')
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      expect(adminMapRes.body.visits.some((v: any) => v.visitId === visitId)).toBe(false);
    });
  });
});

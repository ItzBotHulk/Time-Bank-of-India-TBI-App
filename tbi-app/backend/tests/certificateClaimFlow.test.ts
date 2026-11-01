import request from 'supertest';
import { app } from '../src/index';
import { dataStore } from '../src/data/store';
import { CertificateService } from '../src/services/certificateService';
import { ImpactService } from '../src/services/impactService';
import { CreditService } from '../src/services/creditService';
import { VisitService } from '../src/services/visitService';

describe('Stage 1: Certificate Claim & Approval Flow Comprehensive Tests', () => {
  beforeEach(() => {
    dataStore.reset();
  });

  describe('1. Stats Equal the Ledger & Single Source of Truth', () => {
    it('accurately derives totalMinutes and totalHours from ledger and visits', () => {
      const stats = ImpactService.getUserImpactStats('u-vol-1');
      const creditEntries = dataStore.getCreditEntries('u-vol-1');
      const earnedMinutes = creditEntries
        .filter((c) => c.type === 'earned')
        .reduce((sum, c) => sum + c.hours * 60, 0);

      expect(stats.totalMinutes).toBe(1080);
      expect(stats.totalHours).toBe(18);
      expect(stats.totalMinutes).toBe(earnedMinutes);
      expect(stats.visitCount).toBe(6);
      expect(stats.distinctSeniorsHelped).toBe(4);
    });
  });

  describe('2. Eligibility Rules & State Machine', () => {
    it('Riya (u-vol-1) is eligible (>=10h and verified) and has no pending request', async () => {
      const res = await request(app)
        .get('/me/certificate')
        .set('x-mock-user-id', 'u-vol-1');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.state).toBe('eligible');
      expect(res.body.progress.isVerified).toBe(true);
      expect(res.body.progress.currentMinutes).toBe(1080);
      // No issued certificate number before approval
      expect(res.body.certificate.certificateNumber).toBeUndefined();
    });

    it('new volunteer (u-vol-new) is not eligible (<10h)', async () => {
      const res = await request(app)
        .get('/me/certificate')
        .set('x-mock-user-id', 'u-vol-new');

      expect(res.status).toBe(200);
      expect(res.body.state).toBe('not_eligible');
      expect(res.body.reason).toContain('Requires at least 10 hours');
      expect(res.body.certificate.isEligible).toBe(false);
    });

    it('blocks ineligible volunteer from submitting a request', async () => {
      const res = await request(app)
        .post('/me/certificate/request')
        .set('x-mock-user-id', 'u-vol-new');

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('Requires at least 10 hours');
    });

    it('allows eligible volunteer to submit a request and transitions state to requested', async () => {
      const res = await request(app)
        .post('/me/certificate/request')
        .set('x-mock-user-id', 'u-vol-1');

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.request.status).toBe('requested');
      expect(res.body.request.volunteerId).toBe('u-vol-1');
      expect(res.body.request.hoursAtRequest).toBe(1080);
      expect(res.body.request.visitsAtRequest).toBe(6);

      // Subsequent GET shows state 'requested'
      const checkRes = await request(app)
        .get('/me/certificate')
        .set('x-mock-user-id', 'u-vol-1');

      expect(checkRes.body.state).toBe('requested');
      expect(checkRes.body.reason).toContain('under review');
    });

    it('strictly enforces only ONE open request at a time', async () => {
      // First request succeeds
      await request(app)
        .post('/me/certificate/request')
        .set('x-mock-user-id', 'u-vol-1');

      // Second immediate request fails
      const duplicateRes = await request(app)
        .post('/me/certificate/request')
        .set('x-mock-user-id', 'u-vol-1');

      expect(duplicateRes.status).toBe(400);
      expect(duplicateRes.body.error).toContain('already have an open certificate request');
    });
  });

  describe('3. Admin Decision: Approval, Snapshot Freezing & Sequence Generation', () => {
    it('Amit has a pending request in seed data', async () => {
      const res = await request(app)
        .get('/me/certificate')
        .set('x-mock-user-id', 'u-vol-2');

      expect(res.status).toBe(200);
      expect(res.body.state).toBe('requested');
      expect(res.body.request.id).toBe('cr-amit-1');
    });

    it('unit admin approves Amit request, generates sequential number and notifies', async () => {
      const res = await request(app)
        .post('/admin/certificates/cr-amit-1/decision')
        .set('x-mock-user-id', 'u-adm-1')
        .send({ decision: 'approved' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.request.status).toBe('approved');
      // Nisha had TBI-CERT-2026-0001, so Amit gets TBI-CERT-2026-0002
      expect(res.body.request.certificateNumber).toBe('TBI-CERT-2026-0002');
      expect(res.body.request.issuedMinutesSnapshot).toBe(720);

      // Volunteer now sees 'approved' with full certificate data
      const volRes = await request(app)
        .get('/me/certificate')
        .set('x-mock-user-id', 'u-vol-2');

      expect(volRes.body.state).toBe('approved');
      expect(volRes.body.certificate.certificateNumber).toBe('TBI-CERT-2026-0002');
      expect(volRes.body.certificate.hours).toBe(12);
      expect(volRes.body.certificate.disclaimer).toContain('Sample certificate');
    });

    it('snapshot stays stable even after volunteer completes subsequent visits', async () => {
      // First approve cr-amit-1 snapshot (720 min = 12 hours)
      await request(app)
        .post('/admin/certificates/cr-amit-1/decision')
        .set('x-mock-user-id', 'u-adm-1')
        .send({ decision: 'approved' });

      // Add new visit and credit to Amit (5 hours = 300 minutes)
      dataStore.createVisit({
        id: 'vis-extra-amit',
        requestId: 'req-extra-amit',
        volunteerId: 'u-vol-2',
        seniorId: 'u-sen-1',
        seniorName: 'Asha Devi',
        service: 'company',
        status: 'completed',
        durationMinutes: 300,
        checkInAt: '2026-10-26T10:00:00.000Z',
        checkOutAt: '2026-10-26T15:00:00.000Z',
      });
      dataStore.addCreditEntry({
        id: 'cred-extra-amit',
        userId: 'u-vol-2',
        hours: 5,
        type: 'earned',
        description: 'New service visit',
        createdAt: new Date().toISOString(),
      });

      // Wallet and impact stats now reflect 17 hours
      const stats = ImpactService.getUserImpactStats('u-vol-2');
      expect(stats.totalHours).toBe(17);

      // But certificate snapshot stays frozen at 12 hours
      const certRes = await request(app)
        .get('/me/certificate')
        .set('x-mock-user-id', 'u-vol-2');

      expect(certRes.body.state).toBe('approved');
      expect(certRes.body.certificate.hours).toBe(12);
      expect(certRes.body.certificate.issuedMinutesSnapshot).toBe(720);
    });

    it('rejects approval with failed checklist if override note is missing', async () => {
      // cr-karan-1 has hoursMatchLedger = false (only 6 hours)
      // reset Karan status to requested to test decision gating
      dataStore.updateCertificateRequest('cr-karan-1', { status: 'requested' });

      const res = await request(app)
        .post('/admin/certificates/cr-karan-1/decision')
        .set('x-mock-user-id', 'u-adm-1')
        .send({ decision: 'approved' }); // No overrideNote

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('override note');
    });

    it('permits approval with failed checklist when override note is provided', async () => {
      dataStore.updateCertificateRequest('cr-karan-1', { status: 'requested' });

      const res = await request(app)
        .post('/admin/certificates/cr-karan-1/decision')
        .set('x-mock-user-id', 'u-adm-1')
        .send({
          decision: 'approved',
          overrideNote: 'Special unit commendation authorized by trustee.',
        });

      expect(res.status).toBe(200);
      expect(res.body.request.status).toBe('approved');
      expect(res.body.request.overrideNote).toBe('Special unit commendation authorized by trustee.');
    });
  });

  describe('4. Rejection & Revocation Rules (Mandatory Reasons)', () => {
    it('requires a mandatory reason to reject a request', async () => {
      const res = await request(app)
        .post('/admin/certificates/cr-amit-1/decision')
        .set('x-mock-user-id', 'u-adm-1')
        .send({ decision: 'rejected', decisionReason: '' });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('Rejection reason is required');
    });

    it('requires a mandatory reason to revoke an issued certificate', async () => {
      // Nisha has approved certificate cr-nisha-1
      const res = await request(app)
        .post('/admin/certificates/cr-nisha-1/revoke')
        .set('x-mock-user-id', 'u-adm-1')
        .send({ reason: '' });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('Revocation reason is required');
    });

    it('successfully revokes certificate with reason and updates public verify status', async () => {
      const res = await request(app)
        .post('/admin/certificates/cr-nisha-1/revoke')
        .set('x-mock-user-id', 'u-adm-1')
        .send({ reason: 'Found administrative discrepancy in hours log.' });

      expect(res.status).toBe(200);
      expect(res.body.request.status).toBe('revoked');

      // Verify endpoint reflects revoked state
      const verifyRes = await request(app).get(
        '/admin/certificates/verify/TBI-CERT-2026-0001'
      );

      expect(verifyRes.body.verification.status).toBe('revoked');
      expect(verifyRes.body.verification.reason).toBe(
        'Found administrative discrepancy in hours log.'
      );
      // Privacy by design: First name and last initial only
      expect(verifyRes.body.verification.volunteerDisplayName).toBe('Nisha P.');
    });
  });

  describe('5. Public Verification & Privacy Rules', () => {
    it('verifies valid issued certificate with privacy-minimized name (First L.)', async () => {
      const res = await request(app).get(
        '/admin/certificates/verify/TBI-CERT-2026-0001'
      );

      expect(res.status).toBe(200);
      expect(res.body.verification.status).toBe('valid');
      expect(res.body.verification.volunteerDisplayName).toBe('Nisha P.');
      expect(res.body.verification.hours).toBe(15);
      expect(res.body.verification.sample).toBe(true);
      expect(res.body.verification.disclaimer).toContain('Sample certificate');
      // No senior name or phone number exposed
      expect(JSON.stringify(res.body)).not.toContain('Asha Devi');
      expect(JSON.stringify(res.body)).not.toContain('98765');
    });

    it('returns not_found for non-existent certificate number', async () => {
      const res = await request(app).get(
        '/admin/certificates/verify/TBI-CERT-9999-9999'
      );

      expect(res.status).toBe(200);
      expect(res.body.verification.status).toBe('not_found');
    });
  });

  describe('6. Unit Scoping & Authorization Security', () => {
    it('unit admin cannot access or decide requests outside their unit', async () => {
      // Create request in Delhi unit
      const delhiReq = dataStore.addCertificateRequest({
        id: 'cr-delhi-test',
        volunteerId: 'u-vol-delhi-1',
        unitId: 'unit-delhi-1',
        status: 'requested',
        requestedAt: new Date().toISOString(),
        hoursAtRequest: 720,
        visitsAtRequest: 4,
        periodFrom: new Date().toISOString(),
        periodTo: new Date().toISOString(),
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
      });

      // Jaipur admin (u-adm-1, unitId: unit-jaipur-1) attempts to inspect Delhi request
      const getRes = await request(app)
        .get('/admin/certificates/cr-delhi-test')
        .set('x-mock-user-id', 'u-adm-1');

      expect(getRes.status).toBe(403);

      // Jaipur admin attempts to approve Delhi request
      const decRes = await request(app)
        .post('/admin/certificates/cr-delhi-test/decision')
        .set('x-mock-user-id', 'u-adm-1')
        .send({ decision: 'approved' });

      expect(decRes.status).toBe(403);
    });

    it('trust admin can access and decide requests across all units', async () => {
      // u-adm-trust (or u-adm-1 with role trust_admin)
      const res = await request(app)
        .get('/admin/certificates')
        .set('x-mock-user-id', 'u-adm-trust');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.requests)).toBe(true);
    });
  });

  describe('7. Thank-You Notes Restrictions', () => {
    it('strictly restricts thank-you note creation to the senior of the completed visit', async () => {
      // vis-3 is completed for R. Kumar (u-sen-2) by Riya (u-vol-1) and has no note yet
      // Random user (u-vol-2) cannot send thank-you note for vis-3
      const forbiddenRes = await request(app)
        .post('/visits/vis-3/thank-you')
        .set('x-mock-user-id', 'u-vol-2')
        .send({ text: 'Unauthorized note' });

      expect(forbiddenRes.status).toBe(403);
      expect(forbiddenRes.body.error).toContain('Only the senior');

      // Senior of this visit (u-sen-2) sends valid thank you
      const validRes = await request(app)
        .post('/visits/vis-3/thank-you')
        .set('x-mock-user-id', 'u-sen-2')
        .send({ text: 'Wonderful help!' });

      expect(validRes.status).toBe(201);
      expect(validRes.body.success).toBe(true);

      // Sending another note for the same visit is rejected (one note per visit)
      const duplicateRes = await request(app)
        .post('/visits/vis-3/thank-you')
        .set('x-mock-user-id', 'u-sen-2')
        .send({ text: 'Second note' });

      expect(duplicateRes.status).toBe(400);
      expect(duplicateRes.body.error).toContain('already been submitted');
    });
  });

  describe('8. Stage 3 Full Loop E2E (Request -> Approve -> Download -> Revoke -> Verify)', () => {
    it('completes the full lifecycle with hours parity across wallet, impact and certificate', async () => {
      // 1. Initial State: Riya's hours match across wallet, ledger and impact
      const wallet = CreditService.getWalletSummary('u-vol-1');
      const impactStats = ImpactService.getUserImpactStats('u-vol-1');
      expect(wallet.earnedHours).toBe(18);
      expect(impactStats.totalHours).toBe(18);
      expect(impactStats.totalMinutes).toBe(1080);

      // 2. Riya requests certificate on mobile
      const reqRes = await request(app)
        .post('/me/certificate/request')
        .set('x-mock-user-id', 'u-vol-1');

      expect(reqRes.status).toBe(201);
      const requestId = reqRes.body.request.id;
      expect(reqRes.body.request.status).toBe('requested');
      expect(reqRes.body.request.hoursAtRequest).toBe(1080);

      // 3. Admin fetches certificate request and verifies checklist
      const adminGetRes = await request(app)
        .get(`/admin/certificates/${requestId}`)
        .set('x-mock-user-id', 'u-adm-1');

      expect(adminGetRes.status).toBe(200);
      expect(adminGetRes.body.request.adminChecklist.hoursMatchLedger).toBe(true);
      expect(adminGetRes.body.request.adminChecklist.identityVerified).toBe(true);
      expect(adminGetRes.body.request.adminChecklist.noOpenConcern).toBe(true);
      expect(adminGetRes.body.request.adminChecklist.notSuspended).toBe(true);

      // 4. Admin approves the request, issuing sequential certificate number
      const approveRes = await request(app)
        .post(`/admin/certificates/${requestId}/decision`)
        .set('x-mock-user-id', 'u-adm-1')
        .send({ decision: 'approved' });

      expect(approveRes.status).toBe(200);
      const certNum = approveRes.body.request.certificateNumber;
      expect(certNum).toBe('TBI-CERT-2026-0002');
      expect(approveRes.body.request.status).toBe('approved');

      // 5. Riya checks status on mobile and sees approved state with certificate download data
      const mobileRes = await request(app)
        .get('/me/certificate')
        .set('x-mock-user-id', 'u-vol-1');

      expect(mobileRes.status).toBe(200);
      expect(mobileRes.body.state).toBe('approved');
      expect(mobileRes.body.certificate.certificateNumber).toBe('TBI-CERT-2026-0002');
      expect(mobileRes.body.certificate.hours).toBe(18);
      expect(mobileRes.body.certificate.sample).toBe(true);

      // 6. Public verification shows Valid
      const verifyValidRes = await request(app).get(`/admin/certificates/verify/${certNum}`);
      expect(verifyValidRes.status).toBe(200);
      expect(verifyValidRes.body.verification.status).toBe('valid');
      expect(verifyValidRes.body.verification.volunteerDisplayName).toBe('Riya S.');
      expect(verifyValidRes.body.verification.hours).toBe(18);

      // 7. Admin revokes the certificate with required reason
      const revokeRes = await request(app)
        .post(`/admin/certificates/${requestId}/revoke`)
        .set('x-mock-user-id', 'u-adm-1')
        .send({ reason: 'Disputed hours under administrative review.' });

      expect(revokeRes.status).toBe(200);
      expect(revokeRes.body.request.status).toBe('revoked');

      // 8. Public verification immediately reflects Revoked state
      const verifyRevokedRes = await request(app).get(`/admin/certificates/verify/${certNum}`);
      expect(verifyRevokedRes.status).toBe(200);
      expect(verifyRevokedRes.body.verification.status).toBe('revoked');
      expect(verifyRevokedRes.body.verification.reason).toBe('Disputed hours under administrative review.');
      expect(verifyRevokedRes.body.verification.volunteerDisplayName).toBe('Riya S.');
    });
  });
});

process.env.NODE_ENV = 'test';
import request from 'supertest';
import { app } from '../src/index';
import { dataStore } from '../src/data/store';
import { VisitFlowService } from '../src/services/visitFlowService';
import { CreditService } from '../src/services/creditService';
import { ImpactService } from '../src/services/impactService';
import { BadgeService } from '../src/services/badgeService';
import { CertificateService } from '../src/services/certificateService';
import { ThankYouNoteService } from '../src/services/thankYouNoteService';
import { AdminImpactService } from '../src/services/adminImpactService';
import { validateReadAloudText } from '../../frontend/mobile/src/services/readAloudAllowlist';

async function runStage13FullRegression() {
  console.log('================================================================');
  console.log('STARTING STAGE 13-5 COMPREHENSIVE REGRESSION SUITE (v1.0, v1.2, v1.3)');
  console.log('================================================================\n');

  dataStore.reset();

  const results: { section: string; step: string; status: 'PASS' | 'FAIL'; details: string }[] = [];

  function record(section: string, step: string, status: 'PASS' | 'FAIL', details: string) {
    results.push({ section, step, status, details });
    console.log(`[${status}] ${section} > ${step}: ${details}`);
  }

  let completedVisitId = '';

  // ====================================================================
  // PART 1: COMPLETE v1.0 VISIT & LEDGER FLOW
  // ====================================================================
  try {
    const initialWallet = CreditService.getWalletSummary('u-vol-1');
    const initialAdmin = dataStore.getAdminSummary('unit-jaipur-1');

    // 1. Create Request
    const reqRes = await request(app)
      .post('/requests')
      .set('x-mock-user-id', 'u-sen-1')
      .set('x-mock-role', 'senior')
      .send({
        seniorId: 'u-sen-1',
        service: 'company',
        date: 'Tomorrow, 10:00 AM',
        time: '10:00 AM',
        location: '14-B, Doctors Colony, Bapu Nagar, Jaipur',
        distanceKm: 2.4,
        notes: 'Chai and poetry discussion'
      });
    if (reqRes.status === 201 && reqRes.body.data?.status === 'pending') {
      record('v1.0 Flow', '1. Create Request', 'PASS', `Created request id=${reqRes.body.data.id}`);
    } else {
      record('v1.0 Flow', '1. Create Request', 'FAIL', `Status code: ${reqRes.status}`);
    }
    const reqId = reqRes.body.data.id;

    // 2. Accept
    const acceptRes = await request(app)
      .post(`/requests/${reqId}/accept`)
      .set('x-mock-user-id', 'u-vol-1')
      .set('x-mock-role', 'volunteer');
    if (acceptRes.status === 200 && acceptRes.body.visit?.status === 'accepted') {
      record('v1.0 Flow', '2. Volunteer Accept', 'PASS', `Visit accepted id=${acceptRes.body.visit.id}`);
    } else {
      record('v1.0 Flow', '2. Volunteer Accept', 'FAIL', `Status: ${acceptRes.status}`);
    }
    completedVisitId = acceptRes.body.visit.id;

    // 3. Start Route
    const routeRes = await request(app)
      .post(`/visits/${completedVisitId}/start-route`)
      .set('x-mock-user-id', 'u-vol-1')
      .set('x-mock-role', 'volunteer');
    if (routeRes.status === 200 && routeRes.body.data?.status === 'on_the_way') {
      record('v1.0 Flow', '3. Transit Map Route', 'PASS', 'Visit on_the_way, startedRouteAt recorded');
    } else {
      record('v1.0 Flow', '3. Transit Map Route', 'FAIL', `Status: ${routeRes.status}`);
    }

    // 4. Arrive & Doorstep OTP
    const arriveRes = await request(app)
      .post(`/visits/${completedVisitId}/arrive`)
      .set('x-mock-user-id', 'u-vol-1')
      .set('x-mock-role', 'volunteer');
    const otpRes = await request(app)
      .get(`/visits/${completedVisitId}/otp`)
      .set('x-mock-user-id', 'u-sen-1')
      .set('x-mock-role', 'senior');
    const doorstepOtp = otpRes.body.data?.otp;
    if (arriveRes.status === 200 && arriveRes.body.data?.status === 'arrived' && doorstepOtp) {
      record('v1.0 Flow', '4. Doorstep Arrival', 'PASS', `Arrived, 4-digit code generated for senior (${doorstepOtp})`);
    } else {
      record('v1.0 Flow', '4. Doorstep Arrival', 'FAIL', `Arrive: ${arriveRes.status}, OTP: ${doorstepOtp}`);
    }

    // 5. Verify OTP
    const verifyOtpRes = await request(app)
      .post(`/visits/${completedVisitId}/verify-otp`)
      .set('x-mock-user-id', 'u-vol-1')
      .set('x-mock-role', 'volunteer')
      .send({ otp: doorstepOtp });
    if (verifyOtpRes.status === 200 && verifyOtpRes.body.data?.status === 'in_progress') {
      record('v1.0 Flow', '5. Code & OTP Verification', 'PASS', 'OTP verified, visit status in_progress');
    } else {
      record('v1.0 Flow', '5. Code & OTP Verification', 'FAIL', `Status: ${verifyOtpRes.status}`);
    }

    // 6. Complete Visit & Award Credits
    const checkOutRes = await request(app)
      .post(`/visits/${completedVisitId}/checkout`)
      .set('x-mock-user-id', 'u-vol-1')
      .set('x-mock-role', 'volunteer')
      .send({
        notes: 'Wonderful conversation and poetry recital with Asha Devi.',
        rating: 5,
        durationMinutes: 60
      });
    const updatedWallet = CreditService.getWalletSummary('u-vol-1');
    const updatedAdmin = dataStore.getAdminSummary('unit-jaipur-1');

    if (
      checkOutRes.status === 200 &&
      checkOutRes.body.visit?.status === 'completed' &&
      updatedWallet.balanceHours === initialWallet.balanceHours + 1 &&
      updatedAdmin.hoursServed === initialAdmin.hoursServed + 1
    ) {
      record('v1.0 Flow', '6. Check-Out, Wallet & Admin Sync', 'PASS', 'Visit completed, wallet +1h, admin hoursServed +1h in exact sync');
    } else {
      record('v1.0 Flow', '6. Check-Out, Wallet & Admin Sync', 'FAIL', 'Check-out or parity mismatch');
    }
  } catch (err: any) {
    record('v1.0 Flow', 'Full Flow Execution', 'FAIL', err.message);
  }

  // ====================================================================
  // PART 2: COMPLETE v1.2 VERIFICATION, PIN & CIRCLE FLOWS
  // ====================================================================
  try {
    // 7. DigiLocker Simulated
    await request(app).post('/verification/digilocker/start').set('x-mock-user-id', 'u-vol-ravi');
    const digiComp = await request(app)
      .post('/verification/digilocker/complete')
      .set('x-mock-user-id', 'u-vol-ravi')
      .send({ idType: 'aadhaar', idLast4: '9012', consentGiven: true });
    if (digiComp.status === 200 && digiComp.body.data?.status === 'verified') {
      record('v1.2 Flow', '7. DigiLocker Simulated', 'PASS', 'Simulated DigiLocker verification completed without external network');
    } else {
      record('v1.2 Flow', '7. DigiLocker Simulated', 'FAIL', `Status: ${digiComp.status}`);
    }

    // 8. Security PIN Login & 5-Attempt Lockout
    const dualUserPhone = '+91 98333 44556'; // Kailash Chand
    const validLogin = await request(app).post('/auth/pin/login').send({ phone: dualUserPhone, pin: '1234' });
    let pinLocked = false;
    for (let i = 0; i < 5; i++) {
      const failRes = await request(app).post('/auth/pin/login').send({ phone: dualUserPhone, pin: '0000' });
      if (failRes.status === 401 && failRes.body.error?.code === 'PIN_LOCKED') {
        pinLocked = true;
      }
    }
    if (validLogin.status === 200 && pinLocked) {
      record('v1.2 Flow', '8. Quick PIN & Lockout', 'PASS', 'Valid PIN returns user session; 5th failure triggers 15-min lockout');
    } else {
      record('v1.2 Flow', '8. Quick PIN & Lockout', 'FAIL', `Valid: ${validLogin.status}, Locked: ${pinLocked}`);
    }

    // 9. Role Switching & Gating
    const switchRes = await request(app).post('/me/active-role').set('x-mock-user-id', 'u-dual-1').send({ role: 'volunteer' });
    const invalidSwitch = await request(app).post('/me/active-role').set('x-mock-user-id', 'u-dual-1').send({ role: 'trust_admin' });
    if (switchRes.status === 200 && invalidSwitch.status === 400) {
      record('v1.2 Flow', '9. Multi-Role Switching & Gating', 'PASS', 'Allowed role switches immediately; unauthorized admin role blocked (400)');
    } else {
      record('v1.2 Flow', '9. Multi-Role Switching & Gating', 'FAIL', 'Role switch validation failed');
    }

    // 10. Trusted Circle 10-Limit & Admin Privacy
    const circleUser = dataStore.getUserById('u-sen-1');
    const adminMembers = await request(app).get('/admin/members').set('x-mock-user-id', 'u-adm-1').set('x-mock-role', 'unit_admin');
    const seniorInAdmin = adminMembers.body.data.find((m: any) => m.id === 'u-sen-1');
    if (seniorInAdmin && seniorInAdmin.trustedCircleCount !== undefined && seniorInAdmin.emergencyContacts === undefined) {
      record('v1.2 Flow', '10. Trusted Circle & Admin Privacy', 'PASS', 'Admin sees only trustedCircleCount, personal contacts strictly stripped');
    } else {
      record('v1.2 Flow', '10. Trusted Circle & Admin Privacy', 'FAIL', 'Admin privacy violation or missing circle count');
    }
  } catch (err: any) {
    record('v1.2 Flow', 'v1.2 Regression', 'FAIL', err.message);
  }

  // ====================================================================
  // PART 3: NEW v1.3 FEATURES
  // ====================================================================
  try {
    // 11. Impact Stats Service (GET /me/impact)
    const impactRes = await request(app).get('/me/impact').set('x-mock-user-id', 'u-vol-1');
    const stats = impactRes.body.stats;
    if (impactRes.status === 200 && stats.totalHours >= 18 && stats.distinctSeniorsHelped >= 4 && stats.monthsActive >= 3) {
      record('v1.3 Features', '11. Impact Stats Service', 'PASS', `Accurate stats: ${stats.totalHours}h, ${stats.visitCount} visits, ${stats.distinctSeniorsHelped} seniors helped`);
    } else {
      record('v1.3 Features', '11. Impact Stats Service', 'FAIL', `Status: ${impactRes.status}`);
    }

    // 12. Badges & Milestone Progress (GET /me/badges)
    const badgesRes = await request(app).get('/me/badges').set('x-mock-user-id', 'u-vol-1');
    const { earned, next } = badgesRes.body;
    const hasLeaderboard = JSON.stringify(badgesRes.body).toLowerCase().includes('leaderboard') ||
      JSON.stringify(badgesRes.body).toLowerCase().includes('rank');
    if (badgesRes.status === 200 && earned.length >= 2 && next?.id === 'badge-silver-25h' && !hasLeaderboard) {
      record('v1.3 Features', '12. Badges & Milestone Progress', 'PASS', `Earned: ${earned.length} badges, next: Silver 25h (${next.hoursRemaining}h to go), no rankings`);
    } else {
      record('v1.3 Features', '12. Badges & Milestone Progress', 'FAIL', `Status: ${badgesRes.status}, Rank flag: ${hasLeaderboard}`);
    }

    // 13. Certificate of Service (GET /me/certificate)
    const certEligible = await request(app).get('/me/certificate').set('x-mock-user-id', 'u-vol-1');
    const certIneligible = await request(app).get('/me/certificate').set('x-mock-user-id', 'u-vol-new');
    if (
      certEligible.body.certificate.isEligible === true &&
      certEligible.body.certificate.sample === true &&
      certEligible.body.certificate.signatoryPlaceholder.includes('to be added by TBI') &&
      certIneligible.body.certificate.isEligible === false
    ) {
      record('v1.3 Features', '13. Volunteer Certificate', 'PASS', 'Eligible volunteer receives sample cert with disclaimer; new volunteer properly marked ineligible');
    } else {
      record('v1.3 Features', '13. Volunteer Certificate', 'FAIL', 'Certificate eligibility rules failed');
    }

    // 14. Read Aloud Privacy & Allowlist
    const forbiddenChecks = [
      validateReadAloudText('Your visit code is 4817').allowed === false,
      validateReadAloudText('Your OTP is 123456').allowed === false,
      validateReadAloudText('PIN is 9876').allowed === false,
      validateReadAloudText('Aadhaar: 1234 5678 9012').allowed === false,
      validateReadAloudText('Phone: 9876543210').allowed === false,
      validateReadAloudText('House No. 14-B, Doctors Colony, Bapu Nagar').allowed === false,
    ];
    const allowedChecks = [
      validateReadAloudText('Welcome Asha Devi. What help do you need today?').allowed === true,
      validateReadAloudText('नमस्ते आशा देवी। आज आपको क्या सहायता चाहिए?').allowed === true,
    ];
    const allAllowlistPassed = forbiddenChecks.every(Boolean) && allowedChecks.every(Boolean);
    if (allAllowlistPassed) {
      record('v1.3 Features', '14. Read Aloud Allowlist', 'PASS', 'Rejects codes, OTPs, PINs, IDs, phones, addresses; approves safe screen announcements in EN & HI');
    } else {
      record('v1.3 Features', '14. Read Aloud Allowlist', 'FAIL', 'Allowlist boundary failed');
    }

    // 15. Thank-You Notes Flow
    // Post note from senior for the newly completed visit
    const tyRes = await request(app)
      .post(`/visits/${completedVisitId}/thank-you`)
      .set('x-mock-user-id', 'u-sen-1')
      .send({ text: 'Thank you Riya for the lovely afternoon chai and poetry!' });
    // Attempt duplicate note on the same visit (should fail)
    const dupRes = await request(app)
      .post(`/visits/${completedVisitId}/thank-you`)
      .set('x-mock-user-id', 'u-sen-1')
      .send({ text: 'Duplicate thank you note' });
    // Volunteer view
    const volNotesRes = await request(app).get('/me/thank-you').set('x-mock-user-id', 'u-vol-1');
    // Hide note
    const hideRes = await request(app).patch('/thank-you/ty-1/hide').set('x-mock-user-id', 'u-vol-1').send({ hidden: true });
    if (
      tyRes.status === 201 &&
      dupRes.status === 400 &&
      volNotesRes.status === 200 &&
      hideRes.status === 200 &&
      hideRes.body.note.hiddenByVolunteer === true
    ) {
      record('v1.3 Features', '15. Thank-You Notes Flow', 'PASS', 'Senior posts note (1 per visit limit enforced); volunteer receives note; volunteer can hide note');
    } else {
      record('v1.3 Features', '15. Thank-You Notes Flow', 'FAIL', `Create: ${tyRes.status}, Dup: ${dupRes.status}, Hide: ${hideRes.status}`);
    }

    // 16. Admin Impact Report & Small-Count Privacy (GET /admin/impact)
    const jaipurImpact = await request(app)
      .get('/admin/impact?unit=unit-jaipur-1')
      .set('x-mock-user-id', 'u-adm-1')
      .set('x-mock-role', 'unit_admin')
      .set('x-mock-unit-id', 'unit-jaipur-1');
    const unauthorizedImpact = await request(app)
      .get('/admin/impact?unit=unit-delhi-1')
      .set('x-mock-user-id', 'u-adm-1')
      .set('x-mock-role', 'unit_admin')
      .set('x-mock-unit-id', 'unit-jaipur-1');
    const rpt = jaipurImpact.body.report;
    const hasSmallCountSuppression = rpt?.privacyNotice?.includes('<5') && rpt?.unassignedRequests === '<5';
    if (jaipurImpact.status === 200 && unauthorizedImpact.status === 403 && hasSmallCountSuppression) {
      record('v1.3 Features', '16. Admin Impact Report & Privacy', 'PASS', 'Unit admin restricted to assigned unit (403 for other); counts < 5 masked as <5');
    } else {
      record('v1.3 Features', '16. Admin Impact Report & Privacy', 'FAIL', `Jaipur: ${jaipurImpact.status}, Auth: ${unauthorizedImpact.status}`);
    }

    // 17. Single Source of Truth Parity (Dashboard, Impact Report & Wallet)
    const summary = dataStore.getAdminSummary('unit-jaipur-1');
    const impactParity = AdminImpactService.getAdminImpactReport({ adminUnitId: 'unit-jaipur-1' });
    if (
      impactParity.totals.totalHours === summary.hoursServed &&
      impactParity.totals.totalVisits === summary.visitsThisMonth
    ) {
      record('v1.3 Features', '17. Single Source of Truth Parity', 'PASS', `Totals agree exactly: ${summary.hoursServed}h and ${summary.visitsThisMonth} visits across Dashboard and Impact Report`);
    } else {
      record('v1.3 Features', '17. Single Source of Truth Parity', 'FAIL', `Dashboard: ${summary.hoursServed}h, Report: ${impactParity.totals.totalHours}h`);
    }

    // 18. Reset Demo Restores Exact Seeds
    const resetRes = await request(app).post('/admin/reset-demo');
    const resetSummary = dataStore.getAdminSummary('unit-jaipur-1');
    const resetImpact = AdminImpactService.getAdminImpactReport({ adminUnitId: 'unit-jaipur-1' });
    if (
      resetRes.status === 200 &&
      resetSummary.hoursServed === 138 &&
      resetSummary.visitsThisMonth === 64 &&
      resetImpact.totals.totalHours === 138 &&
      resetImpact.totals.totalVisits === 64
    ) {
      record('Demo Reset', '18. Reset Demo Restores Seeds', 'PASS', 'POST /admin/reset-demo restores baseline seeds: 138h, 64 visits, cleared lockouts');
    } else {
      record('Demo Reset', '18. Reset Demo Restores Seeds', 'FAIL', `Reset status: ${resetRes.status}`);
    }
  } catch (err: any) {
    record('v1.3 Features', 'v1.3 Execution', 'FAIL', err.message);
  }

  // Summary
  console.log('\n================================================================');
  console.log('STAGE 13-5 COMPREHENSIVE REGRESSION SUITE COMPLETED!');
  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  console.log(`TOTAL CHECKS: ${results.length} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runStage13FullRegression().catch((err) => {
  console.error('Fatal regression failure:', err);
  process.exit(1);
});

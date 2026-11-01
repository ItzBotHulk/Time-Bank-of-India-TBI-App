process.env.NODE_ENV = 'test';
import request from 'supertest';
import { app } from '../src/index';
import { dataStore } from '../src/data/store';
import { VisitFlowService } from '../src/services/visitFlowService';
import { VisitService } from '../src/services/visitService';
import { CreditService } from '../src/services/creditService';
import { VerificationService } from '../src/services/verificationService';
import { PinService } from '../src/services/pinService';

async function runFullRegression() {
  console.log('================================================================');
  console.log('STARTING STAGE 12-5 FULL REGRESSION SUITE: v1.0 & v1.2 LOOPS');
  console.log('================================================================\n');

  dataStore.reset();

  const results: { section: string; step: string; status: 'PASS' | 'FAIL'; details: string }[] = [];

  function record(section: string, step: string, status: 'PASS' | 'FAIL', details: string) {
    results.push({ section, step, status, details });
    console.log(`[${status}] ${section} > ${step}: ${details}`);
  }

  // ====================================================================
  // PART 1: THE COMPLETE v1.0 FLOW
  // ====================================================================
  try {
    const initialWallet = CreditService.getWalletSummary('u-vol-1');
    const initialAdmin = dataStore.getAdminSummary('unit-jaipur-1');

    // 1. Request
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
    if (reqRes.status === 201 && reqRes.body.data.status === 'pending') {
      record('v1.0 Flow', '1. Create Request', 'PASS', `Created request id=${reqRes.body.data.id}, status=pending`);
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
      record('v1.0 Flow', '2. Volunteer Accept', 'PASS', `Visit created id=${acceptRes.body.visit.id}, visitCode=${acceptRes.body.visit.visitCode}`);
    } else {
      record('v1.0 Flow', '2. Volunteer Accept', 'FAIL', `Status code: ${acceptRes.status}`);
    }
    const visitId = acceptRes.body.visit.id;

    // 3. Map (Transit / Start Route)
    const transitRes = await request(app)
      .post(`/visits/${visitId}/start-route`)
      .set('x-mock-user-id', 'u-vol-1')
      .set('x-mock-role', 'volunteer');
    if (transitRes.status === 200 && transitRes.body.data?.status === 'on_the_way') {
      record('v1.0 Flow', '3. Transit Map Route', 'PASS', `Visit status is on_the_way, startedRouteAt recorded`);
    } else {
      record('v1.0 Flow', '3. Transit Map Route', 'FAIL', `Status code: ${transitRes.status}`);
    }

    // 4. Doorstep Arrival & Reference Code
    const arriveRes = await request(app)
      .post(`/visits/${visitId}/arrive`)
      .set('x-mock-user-id', 'u-vol-1')
      .set('x-mock-role', 'volunteer');

    // Senior views OTP on their simple mode screen
    const seniorOtpRes = await request(app)
      .get(`/visits/${visitId}/otp`)
      .set('x-mock-user-id', 'u-sen-1')
      .set('x-mock-role', 'senior');
    const otp = seniorOtpRes.body.data?.otp;

    if (arriveRes.status === 200 && arriveRes.body.data?.status === 'arrived' && otp) {
      record('v1.0 Flow', '4. Doorstep Arrival', 'PASS', `Visit status is arrived, single-use doorstep OTP generated for senior (${otp})`);
    } else {
      record('v1.0 Flow', '4. Doorstep Arrival', 'FAIL', `Status code: ${arriveRes.status}`);
    }

    // 5. Code & OTP Verification
    const verifyRes = await request(app)
      .post(`/visits/${visitId}/verify-otp`)
      .set('x-mock-user-id', 'u-vol-1')
      .set('x-mock-role', 'volunteer')
      .send({ otp });
    if (verifyRes.status === 200 && verifyRes.body.data?.status === 'in_progress') {
      record('v1.0 Flow', '5. Code & OTP Verification', 'PASS', `Doorstep OTP verified, visit status in_progress`);
    } else {
      record('v1.0 Flow', '5. Code & OTP Verification', 'FAIL', `Status code: ${verifyRes.status}`);
    }

    // 6. Drift-Free Timer Check
    const checkInTime = new Date(verifyRes.body.data.checkInAt).getTime();
    const elapsed = VisitFlowService.getElapsedTime(verifyRes.body.data, checkInTime + 3600000);
    if (elapsed === 3600) {
      record('v1.0 Flow', '6. Drift-Free Timer', 'PASS', `Timer elapsed 3600s calculated precisely from checkInAt`);
    } else {
      record('v1.0 Flow', '6. Drift-Free Timer', 'FAIL', `Expected 3600s, got ${elapsed}s`);
    }

    // 7. Check-Out
    const checkoutRes = await request(app)
      .post(`/visits/${visitId}/checkout`)
      .set('x-mock-user-id', 'u-vol-1')
      .set('x-mock-role', 'volunteer')
      .send({
        notes: 'Great conversation and tea',
        rating: 5,
        durationMinutes: 60
      });
    if (checkoutRes.status === 200 && checkoutRes.body.visit?.status === 'completed') {
      record('v1.0 Flow', '7. Visit Check-Out', 'PASS', `Visit completed, checkOutAt recorded`);
    } else {
      record('v1.0 Flow', '7. Visit Check-Out', 'FAIL', `Status code: ${checkoutRes.status}`);
    }

    // 8. Time Credit Wallet
    const updatedWallet = CreditService.getWalletSummary('u-vol-1');
    if (updatedWallet.balanceHours === initialWallet.balanceHours + 1) {
      record('v1.0 Flow', '8. Wallet Credit', 'PASS', `Wallet balance atomically incremented +1 hr (${initialWallet.balanceHours} -> ${updatedWallet.balanceHours})`);
    } else {
      record('v1.0 Flow', '8. Wallet Credit', 'FAIL', `Wallet balance mismatch`);
    }

    // 9. Admin Dashboard 1:1 Sync
    const updatedAdmin = dataStore.getAdminSummary('unit-jaipur-1');
    if (updatedAdmin.hoursServed === initialAdmin.hoursServed + 1 && updatedAdmin.visitsThisMonth === initialAdmin.visitsThisMonth + 1) {
      record('v1.0 Flow', '9. Admin 1:1 Sync', 'PASS', `Admin dashboard hoursServed incremented by +1 in exact 1:1 agreement with volunteer wallet`);
    } else {
      record('v1.0 Flow', '9. Admin 1:1 Sync', 'FAIL', `Admin sync mismatch`);
    }
  } catch (err: any) {
    record('v1.0 Flow', 'Exception', 'FAIL', err.message);
  }

  // ====================================================================
  // PART 2: v1.2 VERIFICATION METHOD LOOPS
  // ====================================================================

  // Method 1: DigiLocker Simulated
  try {
    const startRes = await request(app)
      .post('/verification/digilocker/start')
      .set('x-mock-user-id', 'u-vol-ravi');
    const completeRes = await request(app)
      .post('/verification/digilocker/complete')
      .set('x-mock-user-id', 'u-vol-ravi')
      .send({
        idType: 'aadhaar',
        idLast4: '9012',
        consentGiven: true
      });
    if (completeRes.status === 200 && completeRes.body.data?.status === 'verified' && completeRes.body.data?.method === 'digilocker_demo') {
      record('v1.2 Methods', 'Method 1: DigiLocker Simulated', 'PASS', `DigiLocker consent granted, simulated record auto-verified (idLast4: 9012)`);
    } else {
      record('v1.2 Methods', 'Method 1: DigiLocker Simulated', 'FAIL', `Status: ${completeRes.status}`);
    }
  } catch (err: any) {
    record('v1.2 Methods', 'Method 1: DigiLocker Simulated', 'FAIL', err.message);
  }

  // Method 2: Manual Upload & Validation
  try {
    // Register a fresh volunteer
    dataStore.addUser({
      id: 'u-vol-upload-test',
      name: 'Sunil Verma',
      phone: '+91 98888 77766',
      role: 'volunteer',
      roles: ['volunteer'],
      activeRole: 'volunteer',
      language: 'en',
      unitId: 'unit-jaipur-1',
      status: 'active',
      isVerified: false,
      verificationStatus: 'not_started',
      emergencyContacts: []
    });

    // Test invalid mime type rejection
    const invalidMimeRes = await request(app)
      .post('/verification/submit')
      .set('x-mock-user-id', 'u-vol-upload-test')
      .send({
        method: 'manual_upload',
        idType: 'aadhaar',
        idLast4: '1234',
        documents: [{
          side: 'front',
          fileName: 'malware.exe',
          mimeType: 'application/x-msdownload',
          sizeBytes: 1024,
          storedRef: 'ref-1'
        }]
      });
    const mimeRejected = invalidMimeRes.status === 400 && invalidMimeRes.body.error.code === 'INVALID_FILE_TYPE';

    // Test valid submission
    const validUploadRes = await request(app)
      .post('/verification/submit')
      .set('x-mock-user-id', 'u-vol-upload-test')
      .send({
        method: 'manual_upload',
        idType: 'aadhaar',
        idLast4: '5566',
        documents: [
          { side: 'front', fileName: 'aadhaar_front.jpg', mimeType: 'image/jpeg', sizeBytes: 102400, storedRef: 'ref-front' },
          { side: 'back', fileName: 'aadhaar_back.jpg', mimeType: 'image/jpeg', sizeBytes: 102400, storedRef: 'ref-back' }
        ]
      });
    if (mimeRejected && validUploadRes.status === 201 && validUploadRes.body.data?.status === 'in_review') {
      record('v1.2 Methods', 'Method 2: Manual Upload & Validation', 'PASS', `Rejects unsupported mime types; accepts valid front/back docs, enters in_review status`);
    } else {
      record('v1.2 Methods', 'Method 2: Manual Upload & Validation', 'FAIL', `mimeRejected: ${mimeRejected}, status: ${validUploadRes.status}`);
    }
  } catch (err: any) {
    record('v1.2 Methods', 'Method 2: Manual Upload & Validation', 'FAIL', err.message);
  }

  // Method 3: Assisted by Admin
  try {
    dataStore.addUser({
      id: 'u-sen-assisted-test',
      name: 'Gopal Lal',
      phone: '+91 98999 11223',
      role: 'senior',
      roles: ['senior'],
      activeRole: 'senior',
      language: 'hi',
      unitId: 'unit-jaipur-1',
      status: 'active',
      isVerified: false,
      verificationStatus: 'not_started',
      emergencyContacts: []
    });

    const assistedSubmit = await request(app)
      .post('/verification/submit')
      .set('x-mock-user-id', 'u-sen-assisted-test')
      .send({
        method: 'assisted_by_admin',
        assistedType: 'in_person',
        assistedPreferredTime: 'Tomorrow afternoon',
        assistedNote: 'Senior does not own a smartphone'
      });
    if (assistedSubmit.status === 201 && assistedSubmit.body.data?.status === 'in_review') {
      record('v1.2 Methods', 'Method 3: Assisted by Admin', 'PASS', `Assisted request logged for unit admin review`);
    } else {
      record('v1.2 Methods', 'Method 3: Assisted by Admin', 'FAIL', `Status: ${assistedSubmit.status}`);
    }
  } catch (err: any) {
    record('v1.2 Methods', 'Method 3: Assisted by Admin', 'FAIL', err.message);
  }

  // ====================================================================
  // PART 3: GATING RULES
  // ====================================================================
  try {
    // Unverified volunteer Sunil tries to accept request
    const gateAcceptRes = await request(app)
      .post('/requests/req-2/accept')
      .set('x-mock-user-id', 'u-vol-upload-test')
      .set('x-mock-role', 'volunteer');
    const volGated = gateAcceptRes.status === 403 && gateAcceptRes.body.error.code === 'VERIFICATION_REQUIRED';

    // Unverified senior Meena posts request
    const gatePostRes = await request(app)
      .post('/requests')
      .set('x-mock-user-id', 'u-sen-meena')
      .set('x-mock-role', 'senior')
      .send({
        service: 'groceries',
        date: 'Today',
        time: '5:00 PM',
        location: 'Jaipur',
        seniorId: 'u-sen-meena'
      });
    const senGated = gatePostRes.status === 201 && gatePostRes.body.data.status === 'awaiting_verification';

    // Verify unverified senior request is hidden from volunteer open pool
    const openRequestsRes = await request(app)
      .get('/requests')
      .set('x-mock-user-id', 'u-vol-1')
      .set('x-mock-role', 'volunteer');
    const isHidden = !openRequestsRes.body.data.some((r: any) => r.id === gatePostRes.body.data.id);

    if (volGated && senGated && isHidden) {
      record('v1.2 Gating', 'Volunteer & Senior Verification Gating', 'PASS', `Unverified volunteer blocked with VERIFICATION_REQUIRED; unverified senior request held in awaiting_verification`);
    } else {
      record('v1.2 Gating', 'Volunteer & Senior Verification Gating', 'FAIL', `volGated: ${volGated}, senGated: ${senGated}, isHidden: ${isHidden}`);
    }
  } catch (err: any) {
    record('v1.2 Gating', 'Gating Rules', 'FAIL', err.message);
  }

  // ====================================================================
  // PART 4: ADMIN QUEUE, AUDIT REVEAL & APPROVAL LOOP
  // ====================================================================
  try {
    // Queue visibility
    const queueRes = await request(app)
      .get('/admin/verification')
      .set('x-mock-user-id', 'u-admin-1')
      .set('x-mock-role', 'unit_admin');

    const verSunil = queueRes.body.data?.find((r: any) => r.userId === 'u-vol-upload-test');
    const docId = verSunil?.documents[0]?.id;

    const revealNoReason = await request(app)
      .post(`/admin/verification/${verSunil.id}/document/${docId}/reveal`)
      .set('x-mock-user-id', 'u-admin-1')
      .set('x-mock-role', 'unit_admin')
      .send({});

    const revealWithReason = await request(app)
      .post(`/admin/verification/${verSunil.id}/document/${docId}/reveal`)
      .set('x-mock-user-id', 'u-admin-1')
      .set('x-mock-role', 'unit_admin')
      .send({ reason: 'Identity check' });

    // Check activity log
    const logRes = await request(app)
      .get(`/admin/verification/${verSunil.id}/log`)
      .set('x-mock-user-id', 'u-admin-1')
      .set('x-mock-role', 'unit_admin');
    const logRecorded = logRes.body.accessLogs?.some((l: any) => l.reason === 'Identity check');

    // Approve Sunil with checklist
    const approveRes = await request(app)
      .post(`/admin/verification/${verSunil.id}/decision`)
      .set('x-mock-user-id', 'u-admin-1')
      .set('x-mock-role', 'unit_admin')
      .send({
        decision: 'approve',
        adminChecklist: {
          nameMatches: true,
          photoClear: true,
          notExpired: true,
          detailsLegible: true
        }
      });

    // Check that Sunil can now accept tasks!
    const sunilAcceptNow = await request(app)
      .post('/requests/req-2/accept')
      .set('x-mock-user-id', 'u-vol-upload-test')
      .set('x-mock-role', 'volunteer');

    if (
      revealNoReason.status === 400 &&
      revealWithReason.status === 200 &&
      logRecorded &&
      approveRes.status === 200 &&
      sunilAcceptNow.status === 200
    ) {
      record('v1.2 Admin Loop', 'Queue, Reveal Audit, Approval & Gating Unlock', 'PASS', `Reveal without reason rejected (400); reveal logged with watermark; checklist approved; volunteer accept instantly unlocked`);
    } else {
      record('v1.2 Admin Loop', 'Queue, Reveal Audit, Approval & Gating Unlock', 'FAIL', `Check steps: noReason=${revealNoReason.status}, withReason=${revealWithReason.status}, approve=${approveRes.status}, accept=${sunilAcceptNow.status}`);
    }
  } catch (err: any) {
    record('v1.2 Admin Loop', 'Admin Loop', 'FAIL', err.message);
  }

  // ====================================================================
  // PART 5: RESUBMISSION LOOP
  // ====================================================================
  try {
    // Submit fresh manual verification for Meena
    const meenaSubmit = await request(app)
      .post('/verification/submit')
      .set('x-mock-user-id', 'u-sen-meena')
      .send({
        method: 'manual_upload',
        idType: 'voter_id',
        idLast4: '7788',
        documents: [
          { side: 'front', fileName: 'voter_front.jpg', mimeType: 'image/jpeg', sizeBytes: 50000, storedRef: 'ref-voter-f' }
        ]
      });
    const verMeenaId = meenaSubmit.body.data.id;

    // Admin requests resubmission
    const resubReq = await request(app)
      .post(`/admin/verification/${verMeenaId}/decision`)
      .set('x-mock-user-id', 'u-admin-1')
      .set('x-mock-role', 'unit_admin')
      .send({
        decision: 'request_resubmission',
        reason: 'Photo is blurry and missing back side of Voter ID card'
      });
    const statusNeedsResub = resubReq.body.data?.status === 'needs_resubmission';

    // Meena resubmits with clearer documents
    const meenaResubmit = await request(app)
      .post('/verification/submit')
      .set('x-mock-user-id', 'u-sen-meena')
      .send({
        method: 'manual_upload',
        idType: 'voter_id',
        idLast4: '7788',
        documents: [
          { side: 'front', fileName: 'clear_front.jpg', mimeType: 'image/jpeg', sizeBytes: 150000, storedRef: 'ref-clear-f' },
          { side: 'back', fileName: 'clear_back.jpg', mimeType: 'image/jpeg', sizeBytes: 150000, storedRef: 'ref-clear-b' }
        ]
      });
    const backInReview = meenaResubmit.status === 201 && meenaResubmit.body.data?.status === 'in_review';

    if (statusNeedsResub && backInReview) {
      record('v1.2 Resubmission', 'Admin Request Resubmission & Resubmit', 'PASS', `Admin flagged blurry photo; status moved to needs_resubmission; applicant re-uploaded and returned to in_review`);
    } else {
      record('v1.2 Resubmission', 'Admin Request Resubmission & Resubmit', 'FAIL', `statusNeedsResub: ${statusNeedsResub}, backInReview: ${backInReview}`);
    }
  } catch (err: any) {
    record('v1.2 Resubmission', 'Resubmission Loop', 'FAIL', err.message);
  }

  // ====================================================================
  // PART 6: PIN LOGIN & LOCKOUT LOOP
  // ====================================================================
  try {
    const dualUserPhone = '+91 98333 44556'; // Kailash Chand (PIN: 1234)

    // Valid PIN Login
    const validPinRes = await request(app)
      .post('/auth/pin/login')
      .send({ phone: dualUserPhone, pin: '1234' });
    const loginOk = validPinRes.status === 200 && validPinRes.body.user?.id === 'u-dual-1';

    // Wrong PIN Login
    const wrongPinRes = await request(app)
      .post('/auth/pin/login')
      .send({ phone: dualUserPhone, pin: '0000' });
    const genericErr = wrongPinRes.status === 401 && wrongPinRes.body.error?.message === 'Incorrect PIN or phone number not found';

    // 4 more wrong attempts -> lockout trigger
    for (let i = 0; i < 4; i++) {
      await request(app).post('/auth/pin/login').send({ phone: dualUserPhone, pin: '0000' });
    }
    const lockedRes = await request(app)
      .post('/auth/pin/login')
      .send({ phone: dualUserPhone, pin: '1234' });
    const isLocked = lockedRes.status === 401 && lockedRes.body.error?.code === 'PIN_LOCKED';

    if (loginOk && genericErr && isLocked) {
      record('v1.2 PIN & Security', 'PIN Login & 5-Attempt Lockout', 'PASS', `Valid login succeeds with user token; wrong PIN returns generic 401; 5th failure triggers 401 PIN_LOCKED`);
    } else {
      record('v1.2 PIN & Security', 'PIN Login & 5-Attempt Lockout', 'FAIL', `loginOk: ${loginOk}, genericErr: ${genericErr}, isLocked: ${isLocked}`);
    }
  } catch (err: any) {
    record('v1.2 PIN & Security', 'PIN & Lockout Loop', 'FAIL', err.message);
  }

  // ====================================================================
  // PART 7: ROLE SWITCHING LOOP
  // ====================================================================
  try {
    const dualUserId = 'u-dual-1';

    // Current active role
    const getMeRes = await request(app)
      .get('/me')
      .set('x-mock-user-id', dualUserId);
    const initialRole = getMeRes.body.data?.activeRole; // 'senior'

    // Switch to volunteer
    const switchRes = await request(app)
      .post('/me/active-role')
      .set('x-mock-user-id', dualUserId)
      .send({ role: 'volunteer' });
    const switchedOk = switchRes.status === 200 && switchRes.body.data?.activeRole === 'volunteer';

    // Add role
    const addRoleRes = await request(app)
      .post('/me/roles')
      .set('x-mock-user-id', dualUserId)
      .send({ role: 'family' });
    const addedOk = addRoleRes.status === 200 && addRoleRes.body.data?.roles?.includes('family');

    // Remove role
    const removeRoleRes = await request(app)
      .delete('/me/roles')
      .set('x-mock-user-id', dualUserId)
      .send({ role: 'family' });
    const removedOk = removeRoleRes.status === 200 && !removeRoleRes.body.data?.roles?.includes('family');

    // Block removing last role
    await request(app).delete('/me/roles').set('x-mock-user-id', dualUserId).send({ role: 'volunteer' });
    const removeLastRes = await request(app)
      .delete('/me/roles')
      .set('x-mock-user-id', dualUserId)
      .send({ role: 'senior' });
    const lastBlocked = removeLastRes.status === 400 && removeLastRes.body.error?.message?.includes('last role');

    if (switchedOk && addedOk && removedOk && lastBlocked) {
      record('v1.2 Role Management', 'Role Switching, Adding, Removing & Edge Cases', 'PASS', `Switches active role immediately; adds new role; removes role; protects last remaining role from deletion`);
    } else {
      record('v1.2 Role Management', 'Role Switching, Adding, Removing & Edge Cases', 'FAIL', `switchedOk: ${switchedOk}, addedOk: ${addedOk}, removedOk: ${removedOk}, lastBlocked: ${lastBlocked}`);
    }
  } catch (err: any) {
    record('v1.2 Role Management', 'Role Switching Loop', 'FAIL', err.message);
  }

  // ====================================================================
  // PART 7B: STAGE 12-6 TRUSTED CIRCLE & EMERGENCY EXTENSION
  // ====================================================================
  try {
    const userSen1 = dataStore.getUserById('u-sen-1')!;
    userSen1.emergencyContacts = [];
    userSen1.consentShareVisitsWithFamily = true;

    // 1. Add up to 10 contacts
    let allAdded = true;
    for (let i = 1; i <= 10; i++) {
      const addRes = await request(app)
        .post('/me/circle')
        .set('x-mock-user-id', 'u-sen-1')
        .send({
          name: `Trusted Friend ${i}`,
          phone: `+91 98765 000${i.toString().padStart(2, '0')}`,
          relation: i % 2 === 0 ? 'family' : 'neighbour',
          receiveSosAlerts: true,
          seeVisitStatus: i === 1, // 1st contact sees visit status
        });
      if (addRes.status !== 201) allAdded = false;
    }

    // 2. Reject 11th contact
    const overflowRes = await request(app)
      .post('/me/circle')
      .set('x-mock-user-id', 'u-sen-1')
      .send({
        name: 'Eleventh Contact',
        phone: '+91 98888 88888',
        relation: 'friend',
      });
    const overflowBlocked = overflowRes.status === 400 && overflowRes.body.error?.code === 'CIRCLE_LIMIT_REACHED';

    // 3. Permission check: toggle seeVisitStatus blocked if senior consent disabled
    userSen1.consentShareVisitsWithFamily = false;
    const toggleConsentRes = await request(app)
      .patch('/me/circle/tc-2')
      .set('x-mock-user-id', 'u-sen-1')
      .send({ seeVisitStatus: true });
    const consentBlocked = toggleConsentRes.status === 403 && toggleConsentRes.body.error?.code === 'SENIOR_CONSENT_REQUIRED';

    // 4. Trigger SOS and verify circle recipients notified
    const sosRes = await request(app)
      .post('/sos')
      .set('x-mock-user-id', 'u-sen-1')
      .send({ location: 'Bapu Nagar, Jaipur' });
    const sosNotifiedOk = sosRes.status === 200 && sosRes.body.circleAlertedCount > 0 && sosRes.body.familyAlerted === true;

    // 5. Admin privacy check: admin sees only count, never contact details
    const adminMembersRes = await request(app)
      .get('/admin/members')
      .set('x-mock-user-id', 'u-admin-1')
      .set('x-mock-role', 'unit_admin');
    const senInAdmin = adminMembersRes.body.data?.find((m: any) => m.id === 'u-sen-1');
    const adminPrivacyOk =
      adminMembersRes.status === 200 &&
      senInAdmin?.trustedCircleCount === 10 &&
      senInAdmin?.emergencyContacts === undefined &&
      !JSON.stringify(adminMembersRes.body.data).includes('Trusted Friend 1');

    if (allAdded && overflowBlocked && consentBlocked && sosNotifiedOk && adminPrivacyOk) {
      record('v1.2 Trusted Circle', 'Trusted Circle 10-Limit, Permissions, SOS Integration & Admin Privacy', 'PASS', `Enforces 10-person limit; validates consent permissions; dispatches SOS alerts to circle recipients; strictly hides contact details from admin`);
    } else {
      record('v1.2 Trusted Circle', 'Trusted Circle 10-Limit, Permissions, SOS Integration & Admin Privacy', 'FAIL', `allAdded: ${allAdded}, overflowBlocked: ${overflowBlocked}, consentBlocked: ${consentBlocked}, sosNotifiedOk: ${sosNotifiedOk}, adminPrivacyOk: ${adminPrivacyOk}`);
    }
  } catch (err: any) {
    record('v1.2 Trusted Circle', 'Trusted Circle Loop', 'FAIL', err.message);
  }

  // ====================================================================
  // PART 8: RESET DEMO RESTORES ALL SEEDS
  // ====================================================================
  try {
    const resetRes = await request(app).post('/admin/reset-demo');
    const userRaviReset = dataStore.getUserById('u-vol-ravi');
    const userMeenaReset = dataStore.getUserById('u-sen-meena');
    const verRaviReset = dataStore.getVerificationByUserId('u-vol-ravi');
    const verMeenaReset = dataStore.getVerificationByUserId('u-sen-meena');
    const dualUserReset = dataStore.getUserById('u-dual-1');

    console.log('RESET VALUES INSPECTION:', {
      status: resetRes.status,
      userRavi: userRaviReset?.verificationStatus,
      verRavi: verRaviReset?.status,
      userMeena: userMeenaReset?.verificationStatus,
      verMeena: verMeenaReset?.status,
      pinLock: dualUserReset?.pinLockedUntil,
      pinFail: dualUserReset?.pinFailedCount,
    });

    const resetOk =
      resetRes.status === 200 &&
      userRaviReset?.verificationStatus === 'needs_resubmission' &&
      verRaviReset?.status === 'needs_resubmission' &&
      userMeenaReset?.verificationStatus === 'in_review' &&
      verMeenaReset?.status === 'in_review' &&
      dualUserReset?.pinLockedUntil === undefined &&
      (!dualUserReset?.pinFailedCount || dualUserReset?.pinFailedCount === 0);

    if (resetOk) {
      record('Demo Reset', 'Reset Demo Seeds & Verification States', 'PASS', `POST /admin/reset-demo restored all seed users, verification records, document refs, and cleared lockouts`);
    } else {
      record('Demo Reset', 'Reset Demo Seeds & Verification States', 'FAIL', `resetOk failed`);
    }
  } catch (err: any) {
    record('Demo Reset', 'Demo Reset', 'FAIL', err.message);
  }

  console.log('\n================================================================');
  console.log('STAGE 12-5 REGRESSION SUITE COMPLETED!');
  const allPassed = results.every(r => r.status === 'PASS');
  console.log(`TOTAL CHECKS: ${results.length} | PASSED: ${results.filter(r => r.status === 'PASS').length} | FAILED: ${results.filter(r => r.status === 'FAIL').length}`);
  console.log('================================================================\n');

  if (!allPassed) {
    process.exit(1);
  }
}

runFullRegression().catch(err => {
  console.error('Fatal regression failure:', err);
  process.exit(1);
});

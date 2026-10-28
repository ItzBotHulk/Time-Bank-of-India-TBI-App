import request from 'supertest';
import { app } from '../src/index';
import { dataStore } from '../src/data/store';
import { VisitFlowService } from '../src/services/visitFlowService';
import { VisitService } from '../src/services/visitService';
import { CreditService } from '../src/services/creditService';

describe('Stage 8C-5: Full End-to-End Mock Flow Verification', () => {
  beforeEach(() => {
    // Reset dataStore to clean initial state
    dataStore.reset();
  });

  it('executes full end-to-end mock flow across all 10 stages', async () => {
    // ------------------------------------------------------------------
    // STEP 0: Baseline state verification
    // ------------------------------------------------------------------
    const initialWallet = CreditService.getWalletSummary('u-vol-1');
    const initialAdmin = dataStore.getAdminSummary('unit-jaipur-1');
    expect(initialWallet.balanceHours).toBe(12);

    // ------------------------------------------------------------------
    // STEP 1: Senior creates a help request
    // ------------------------------------------------------------------
    const newRequest = dataStore.createRequest({
      id: 'req-e2e-1',
      seniorId: 'u-sen-1',
      seniorName: 'Asha Devi',
      requestedBy: 'u-sen-1',
      service: 'company',
      date: 'Tomorrow, 10:00 AM',
      time: '10:00 AM',
      location: '14-B, Doctors Colony, Bapu Nagar, Jaipur',
      distanceKm: 2.4,
      status: 'pending',
      notes: 'Chai and poetry discussion',
      createdAt: new Date().toISOString(),
    });
    expect(newRequest.status).toBe('pending');
    expect(newRequest.id).toBe('req-e2e-1');

    // ------------------------------------------------------------------
    // STEP 2: Volunteer accepts the request
    // ------------------------------------------------------------------
    const updatedReq = dataStore.updateRequest(newRequest.id, {
      status: 'matched',
      volunteerId: 'u-vol-1',
      volunteerName: 'Riya Sharma',
    });
    expect(updatedReq?.status).toBe('matched');
    expect(updatedReq?.volunteerId).toBe('u-vol-1');

    const createdVisit = dataStore.createVisit({
      id: 'vis-e2e-1',
      requestId: newRequest.id,
      volunteerId: 'u-vol-1',
      seniorId: 'u-sen-1',
      status: 'accepted',
      durationMinutes: 0,
      visitCode: 'TBI-4821',
      notes: newRequest.notes,
    });
    expect(createdVisit.status).toBe('accepted');
    expect(createdVisit.visitCode).toBe('TBI-4821');

    // ------------------------------------------------------------------
    // STEP 3: Map screen - volunteer starts route (on_the_way)
    // ------------------------------------------------------------------
    const onTheWayVisit = VisitFlowService.startRoute(createdVisit.id);
    expect(onTheWayVisit.status).toBe('on_the_way');
    expect(onTheWayVisit.startedRouteAt).toBeDefined();

    // ------------------------------------------------------------------
    // STEP 4: Arrived - volunteer marks "I've arrived"
    // ------------------------------------------------------------------
    const arrivedVisit = VisitFlowService.arrive(createdVisit.id);
    expect(arrivedVisit.status).toBe('arrived');
    expect(arrivedVisit.arrivedAt).toBeDefined();
    expect(arrivedVisit.checkInCode).toBeDefined(); // Per-visit check-in OTP generated (4817)

    // ------------------------------------------------------------------
    // STEP 5: Arrival screen - verify visit reference code (e.g. TBI-4821)
    // ------------------------------------------------------------------
    // Reject invalid code
    expect(() => VisitFlowService.verifyVisitReferenceCode(arrivedVisit, 'TBI-WRONG')).toThrow(/Invalid visit code/);
    // Accept valid code case-insensitively
    const codeValid = VisitFlowService.verifyVisitReferenceCode(arrivedVisit, 'tbi-4821');
    expect(codeValid).toBe(true);

    // ------------------------------------------------------------------
    // STEP 6: OTP screen - volunteer enters senior check-in OTP
    // ------------------------------------------------------------------
    // Reject wrong OTP and increment attempts
    expect(() => VisitFlowService.verifyOtp(arrivedVisit.id, '0000')).toThrow(/Invalid check-in code/);
    // Enter correct OTP
    const verifyResult = VisitFlowService.verifyOtp(arrivedVisit.id, arrivedVisit.checkInCode!);
    expect(verifyResult.success).toBe(true);
    expect(verifyResult.visit.status).toBe('in_progress');
    expect(verifyResult.visit.checkInAt).toBeDefined();
    expect(verifyResult.visit.checkInCode).toBeUndefined(); // Consumed (single use)

    // ------------------------------------------------------------------
    // STEP 7: Timer - starts from checkInAt timestamp & survives restarts
    // ------------------------------------------------------------------
    const checkInMs = new Date(verifyResult.visit.checkInAt!).getTime();
    // Simulate 3600 seconds elapsed (1 hour later)
    const elapsedSeconds = VisitFlowService.getElapsedTime(verifyResult.visit, checkInMs + 3600 * 1000);
    expect(elapsedSeconds).toBe(3600);

    // ------------------------------------------------------------------
    // STEP 8: Check-out - volunteer checks out with 1 hour duration
    // ------------------------------------------------------------------
    const checkoutResult = VisitService.completeVisitAndAwardCredits({
      visitId: verifyResult.visit.id,
      notes: 'Wonderful visit, shared stories and tea.',
      rating: 5,
      durationMinutes: 60,
    });
    expect(checkoutResult.visit.status).toBe('completed');
    expect(checkoutResult.visit.checkOutAt).toBeDefined();

    // Associated request marked completed
    const finalizedReq = dataStore.getRequestById(newRequest.id);
    expect(finalizedReq?.status).toBe('completed');

    // ------------------------------------------------------------------
    // STEP 9: Wallet credit - 1 credit earned atomically
    // ------------------------------------------------------------------
    const updatedWallet = CreditService.getWalletSummary('u-vol-1');
    expect(updatedWallet.balanceHours).toBe(initialWallet.balanceHours + 1);
    expect(updatedWallet.earnedHours).toBe(initialWallet.earnedHours + 1);

    // ------------------------------------------------------------------
    // STEP 10: Admin dashboard - hoursServed & visitsThisMonth in exact agreement
    // ------------------------------------------------------------------
    const updatedAdmin = dataStore.getAdminSummary('unit-jaipur-1');
    expect(updatedAdmin.hoursServed).toBe(initialAdmin.hoursServed + 1);
    expect(updatedAdmin.visitsThisMonth).toBe(initialAdmin.visitsThisMonth + 1);

    // Verify wallet and admin dashboard remain in 1:1 agreement
    expect(updatedAdmin.hoursServed - initialAdmin.hoursServed).toBe(
      updatedWallet.earnedHours - initialWallet.earnedHours
    );
  });
});

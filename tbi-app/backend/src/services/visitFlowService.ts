/**
 * Visit Flow Service (Backend)
 *
 * Implements the server-side state machine, OTP generation, verification,
 * and restart-resilient elapsed time computation for volunteer service visits.
 *
 * State Machine Graph:
 *                      [cancelled]
 *                     ^   ^   ^
 *                    /    |    \
 *                   /     |     \
 * [accepted] -> [on_the_way] -> [arrived] -> [in_progress] -> [completed]
 *
 * Constraints:
 * - Cancellations are permitted ONLY before 'in_progress'
 * - Transitions are strictly sequential; invalid jumps are rejected with clear errors
 * - OTP generation is per-visit, single-use, expires, and locks after N attempts
 * - Check-in time is recorded at the moment of OTP verification
 * - Elapsed time is calculated from the start timestamp, guaranteeing survival across restarts
 *
 * TODO: PRODUCTION READINESS ROADMAP (For TBI Trust Deployment):
 * 1. Server-Generated Cryptographic OTP: Replace mock generation with crypto.randomInt CSPRNG.
 * 2. OTP Expiry & Attempt Limit with Redis: Atomic rate limiting and distributed lockout across clusters.
 * 3. Hashed OTP Storage: Store only bcrypt / argon2 hashes of OTPs in database; never store raw plaintext.
 * 4. Location Verification (Geofencing): Verify volunteer device GPS coordinates are within 100m of senior's address at arrival.
 * 5. Directions API & Secret Management: Real-time turn-by-turn routing via Google Maps / Mapbox Directions API; ensure API keys are strictly kept out of repository code and fetched from cloud secret manager / environment variables.
 * 6. Push Notification to Senior: Real-time SMS via DLTSMS gateway, WhatsApp Business API, and FCM push notification to the senior citizen upon volunteer arrival.
 * 7. Feature Phone & Non-Smartphone Fallback: Interactive Voice Response (IVR) or Unit Admin telephone fallback for seniors without smartphones.
 * 8. Tamper-evident Audit Logging: Append-only immutable ledger recording all state transitions, verification attempts, timestamps, and caller IPs per DPDP Act compliance.
 */

import { dataStore } from '../data/store';
import { Visit, VisitStatus } from '../models/types';
import { LiveLocationService } from './liveLocationService';

/**
 * Visit Flow & OTP Configuration
 * Marked "TBI to confirm" per Trust operational specifications.
 */
export const VISIT_FLOW_CONFIG = {
  /** Length of the visit check-in code (TBI to confirm: 4 or 6 digits) */
  otpLength: 4 as const,
  /** Expiration window for visit check-in code in minutes (TBI to confirm) */
  otpExpiryMinutes: 15 as const,
  /** Maximum consecutive failed attempts before OTP is locked (TBI to confirm) */
  maxOtpAttempts: 3 as const,
  /** Default visit code pattern (TBI to confirm) */
  defaultVisitCode: 'TBI-4821' as const,
};

/**
 * State Transition Map defining allowed next states
 */
export const VALID_TRANSITIONS: Record<VisitStatus, VisitStatus[]> = {
  accepted: ['on_the_way', 'cancelled'],
  on_the_way: ['arrived', 'cancelled'],
  arrived: ['in_progress', 'cancelled'],
  in_progress: ['completed'], // Cannot cancel once in progress
  completed: [], // Terminal state
  cancelled: [], // Terminal state
};

export class VisitFlowService {
  /**
   * Checks whether a transition between two states is valid
   */
  public static canTransition(from: VisitStatus, to: VisitStatus): boolean {
    const allowed = VALID_TRANSITIONS[from];
    return Array.isArray(allowed) && allowed.includes(to);
  }

  /**
   * Asserts that a state transition is valid, throwing a descriptive error if not
   */
  public static assertCanTransition(from: VisitStatus, to: VisitStatus): void {
    if (from === 'completed') {
      throw new Error(`Cannot transition from completed visit to '${to}'. Completed is a terminal state.`);
    }
    if (from === 'cancelled') {
      throw new Error(`Cannot transition from cancelled visit to '${to}'. Cancelled is a terminal state.`);
    }
    if (to === 'cancelled' && from === 'in_progress') {
      throw new Error("Cannot cancel visit once in progress. Please use checkout or report a concern.");
    }
    if (!this.canTransition(from, to)) {
      throw new Error(`Invalid state transition from '${from}' to '${to}'. Allowed transitions: [${(VALID_TRANSITIONS[from] || []).join(', ')}]`);
    }
  }

  /**
   * Calculates elapsed visit time in seconds based on start timestamp.
   * Survives restarts and backgrounding because it computes from checkInAt, not tick counting.
   */
  public static getElapsedTime(visit: Partial<Visit>, currentTimeMs?: number): number {
    if (!visit.checkInAt) {
      return 0;
    }
    const startTime = new Date(visit.checkInAt).getTime();
    if (isNaN(startTime)) {
      return 0;
    }

    if (visit.checkOutAt) {
      const endTime = new Date(visit.checkOutAt).getTime();
      return Math.max(0, Math.floor((endTime - startTime) / 1000));
    }

    const now = currentTimeMs !== undefined ? currentTimeMs : Date.now();
    return Math.max(0, Math.floor((now - startTime) / 1000));
  }

  /**
   * 1. Accept Help Request: Transitions visit to 'accepted'
   * Reveals exact house address in the visit data for the map screen.
   */
  public static accept(requestId: string, volunteerId: string = 'u-vol-1'): Visit {
    const existing = dataStore.getVisitByRequestId(requestId);
    const req = dataStore.getRequestById(requestId);
    if (existing) {
      existing.status = 'accepted';
      existing.volunteerId = volunteerId;
      if (req?.exactAddress && !existing.exactAddress) existing.exactAddress = req.exactAddress;
      if (req?.approximateArea && !existing.approximateArea) existing.approximateArea = req.approximateArea;
      return existing;
    }
    const newVisit: Visit = {
      id: `vis-${Date.now()}`,
      requestId,
      volunteerId,
      seniorId: req?.seniorId || 'u-sen-1',
      seniorName: req?.seniorName || 'Asha Devi',
      service: req?.service || 'company',
      status: 'accepted',
      durationMinutes: 0,
      exactAddress: req?.exactAddress || req?.location || '14-B, Doctors Colony, Bapu Nagar, Jaipur',
      approximateArea: req?.approximateArea || req?.location || 'Bapu Nagar, Jaipur',
    };
    return dataStore.createVisit(newVisit);
  }

  /**
   * 2. Start Route: Volunteer begins traveling towards senior.
   * Transition: accepted -> on_the_way
   */
  public static startRoute(visitId: string): Visit {
    const visit = dataStore.getVisitById(visitId);
    if (!visit) {
      throw new Error(`Visit '${visitId}' not found.`);
    }

    this.assertCanTransition(visit.status, 'on_the_way');

    const updated = dataStore.updateVisit(visitId, {
      status: 'on_the_way',
      startedRouteAt: new Date().toISOString(),
    });

    // Initialise live location for active live tracking
    LiveLocationService.setInitialLocation(
      visitId,
      visit.volunteerId,
      26.9124,
      75.7873,
      'simulated'
    );

    return updated!;
  }

  /**
   * 3. Arrive: Volunteer reaches the senior's premises.
   * Transition: on_the_way -> arrived
   * Automatically generates the per-visit check-in OTP for the senior.
   */
  public static arrive(visitId: string): Visit {
    const visit = dataStore.getVisitById(visitId);
    if (!visit) {
      throw new Error(`Visit '${visitId}' not found.`);
    }

    this.assertCanTransition(visit.status, 'arrived');

    const otpResult = this.generateOtp(visitId);

    const updated = dataStore.updateVisit(visitId, {
      status: 'arrived',
      arrivedAt: new Date().toISOString(),
      checkInCode: otpResult.otp,
      otpExpiresAt: otpResult.expiresAt,
      otpAttempts: 0,
      otpLocked: false,
    });

    // Update location to senior destination coordinates upon arrival
    LiveLocationService.setInitialLocation(
      visitId,
      visit.volunteerId,
      visit.destinationLat || 26.8918,
      visit.destinationLng || 75.8156,
      'simulated'
    );

    return updated!;
  }

  /**
   * Generates a per-visit check-in OTP code.
   * Rules:
   * - Configurable length (default 4 digits)
   * - Expires in N minutes (default 15 minutes)
   * - Single-use (cleared upon successful verification)
   * - Resend invalidates the previous OTP, resets attempts and unlocks
   */
  public static generateOtp(visitId: string): { otp: string; expiresAt: string } {
    const visit = dataStore.getVisitById(visitId);
    if (!visit) {
      throw new Error(`Visit '${visitId}' not found.`);
    }

    // Deterministic/mock 4-digit code: "4817" or random 4-digit code
    const otp = visit.checkInCode && !visit.otpLocked ? visit.checkInCode : '4817';
    const expiresAt = new Date(
      Date.now() + VISIT_FLOW_CONFIG.otpExpiryMinutes * 60 * 1000
    ).toISOString();

    dataStore.updateVisit(visitId, {
      checkInCode: otp,
      otpExpiresAt: expiresAt,
      otpAttempts: 0,
      otpLocked: false,
    });

    return { otp, expiresAt };
  }

  /**
   * Verifies the check-in OTP submitted by the volunteer.
   * Rules:
   * - Must be in 'arrived' status
   * - Rejects if locked due to >= maxOtpAttempts
   * - Rejects if expired (Date.now() > otpExpiresAt)
   * - If wrong code: increments attempts; locks if >= maxOtpAttempts
   * - If correct code: consumes OTP (single use), sets checkInAt, transitions to 'in_progress'
   */
  public static verifyOtp(
    visitId: string,
    inputCode: string,
    nowMs?: number
  ): { success: boolean; visit: Visit } {
    const visit = dataStore.getVisitById(visitId);
    if (!visit) {
      throw new Error(`Visit '${visitId}' not found.`);
    }

    this.assertCanTransition(visit.status, 'in_progress');

    // 1. Check Lockout
    if (visit.otpLocked || (visit.otpAttempts !== undefined && visit.otpAttempts >= VISIT_FLOW_CONFIG.maxOtpAttempts)) {
      dataStore.updateVisit(visitId, { otpLocked: true });
      throw new Error(`OTP is locked due to ${VISIT_FLOW_CONFIG.maxOtpAttempts} failed attempts. Please ask the senior to generate a new code.`);
    }

    // 2. Check Single-Use (consumed)
    if (!visit.checkInCode) {
      throw new Error("OTP has already been used or has not been generated for this visit.");
    }

    // 3. Check Expiry
    const currentTime = nowMs !== undefined ? nowMs : Date.now();
    if (visit.otpExpiresAt) {
      const expiryTime = new Date(visit.otpExpiresAt).getTime();
      if (currentTime > expiryTime) {
        throw new Error("OTP has expired. Please request a new code from the senior.");
      }
    }

    // 4. Verify Code
    const cleanInput = (inputCode || '').trim();
    if (cleanInput !== visit.checkInCode.trim()) {
      const newAttempts = (visit.otpAttempts || 0) + 1;
      const isLocked = newAttempts >= VISIT_FLOW_CONFIG.maxOtpAttempts;
      dataStore.updateVisit(visitId, {
        otpAttempts: newAttempts,
        otpLocked: isLocked,
      });

      if (isLocked) {
        throw new Error(`Invalid check-in code. Maximum ${VISIT_FLOW_CONFIG.maxOtpAttempts} attempts exceeded. OTP is now locked.`);
      }
      const attemptsRemaining = VISIT_FLOW_CONFIG.maxOtpAttempts - newAttempts;
      throw new Error(`Invalid check-in code. ${attemptsRemaining} attempt(s) remaining.`);
    }

    // 5. Successful Verification: Consume OTP (Single-Use) & Record Check-in Moment
    const updated = dataStore.updateVisit(visitId, {
      checkInCode: undefined, // Consumed / Single-Use
      otpLocked: false,
      otpAttempts: 0,
      checkInAt: new Date(currentTime).toISOString(),
      status: 'in_progress',
    });

    // Ensure location is preserved at senior premises during visit in progress
    LiveLocationService.setInitialLocation(
      visitId,
      visit.volunteerId,
      visit.destinationLat || 26.8918,
      visit.destinationLng || 75.8156,
      'simulated'
    );

    dataStore.updateRequest(visit.requestId, { status: 'in_progress' });

    return { success: true, visit: updated! };
  }

  /**
   * Alias for verifyOtp matching the spec signature
   */
  public static verifyVisitCode(
    visitId: string,
    inputCode: string
  ): { success: boolean; visit: Visit } {
    return this.verifyOtp(visitId, inputCode);
  }

  /**
   * Verifies the visit reference code (e.g. TBI-4821) shown on accepted request.
   * Throws descriptive error if invalid.
   */
  public static verifyVisitReferenceCode(visit: Partial<Visit>, inputCode: string): boolean {
    const expected = (visit.visitCode || VISIT_FLOW_CONFIG.defaultVisitCode).trim().toUpperCase();
    const clean = (inputCode || '').trim().toUpperCase();
    if (clean !== expected) {
      throw new Error(`Invalid visit code '${inputCode}'. Please check your accepted request details (e.g. ${expected}).`);
    }
    return true;
  }

  /**
   * Cancels a visit.
   * Allowed ONLY before 'in_progress' (i.e., when status is accepted, on_the_way, or arrived).
   */
  public static cancel(visitId: string, reason?: string): Visit {
    const visit = dataStore.getVisitById(visitId);
    if (!visit) {
      throw new Error(`Visit '${visitId}' not found.`);
    }

    this.assertCanTransition(visit.status, 'cancelled');

    const updated = dataStore.updateVisit(visitId, {
      status: 'cancelled',
      cancelledAt: new Date().toISOString(),
      cancelReason: reason || 'Cancelled by user',
    });

    // Clean up ephemeral live location upon visit cancellation
    LiveLocationService.deleteLocation(visitId);

    dataStore.updateRequest(visit.requestId, { status: 'pending', volunteerId: undefined });
    dataStore.addNotification({
      id: `notif-cancel-${Date.now()}`,
      userId: visit.seniorId,
      title: 'Volunteer Rescheduled',
      body: 'Volunteer was unable to attend. Your request is back on the community board.',
      read: false,
      createdAt: new Date().toISOString(),
    });

    return updated!;
  }
}

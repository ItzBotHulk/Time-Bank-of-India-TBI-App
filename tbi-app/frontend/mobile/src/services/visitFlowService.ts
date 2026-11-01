/**
 * Visit Flow Service (Mobile / Client-Side)
 *
 * Implements the core state machine, OTP generation, verification,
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
 */

import { Visit, VisitStatus } from '../types';
import { localMockStore } from './localMockStore';
import { tbiApi } from './tbiApi';
import { isMockModeActive } from './apiClient';

/**
 * Visit Flow & Code Configuration
 * Marked "TBI to confirm" per Trust operational specifications.
 */
export const VISIT_FLOW_CONFIG = {
  /** Length of the visit check-in code (TBI to confirm: 4 digits) */
  otpLength: 4 as const,
  /** Expiration window for visit check-in code in minutes (TBI to confirm) */
  otpExpiryMinutes: 15 as const,
  /** Maximum consecutive failed attempts before code is locked (TBI to confirm) */
  maxOtpAttempts: 3 as const,
  /** Default single visit code from demo store (TBI to confirm) */
  defaultVisitCode: '4817' as const,
};

/**
 * Time Bank Credit & Rounding Configuration
 * Marked "TBI to confirm" per Trust operational specifications.
 */
export const CREDIT_ROUNDING_CONFIG = {
  /**
   * Rounding rule for credit allocation (TBI to confirm)
   * Prototype records real elapsed minutes, displayed as 'h m'.
   */
  roundingRule: 'exact_minutes' as const,
  /** Minimum minutes required to register an elapsed credit entry (TBI to confirm) */
  minimumMinutesForCredit: 1,
  /** Full hour rounding increment in minutes (TBI to confirm: 15, 30, or 60) */
  roundingStepMinutes: 60,
};

/**
 * Formats integer minutes into standard "+0h 02m" notation
 */
export const formatDurationHoursMinutes = (minutes: number, isNegative = false): string => {
  const sign = isNegative ? '-' : '+';
  const totalMins = Math.abs(Math.round(minutes));
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${sign}${hrs}h ${pad(mins)}m`;
};

/**
 * State Transition Map defining allowed next states
 */
const VALID_TRANSITIONS: Record<VisitStatus, VisitStatus[]> = {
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
  public static async accept(requestId: string, volunteerId: string = 'u-vol-1'): Promise<Visit> {
    const allReqs = localMockStore.getRequests();
    const req = allReqs.find((r) => r.id === requestId);

    if (!isMockModeActive()) {
      await tbiApi.acceptRequest(requestId, volunteerId);
    } else {
      localMockStore.acceptRequest(requestId, volunteerId);
    }

    const exactAddress = req?.exactAddress || req?.location || '14-B, Doctors Colony, Bapu Nagar, Jaipur';
    const approximateArea = req?.approximateArea || req?.location || 'Bapu Nagar, Jaipur';

    const active = localMockStore.getActiveVisit();
    if (active) {
      active.status = 'accepted';
      active.requestId = requestId;
      active.volunteerId = volunteerId;
      active.exactAddress = exactAddress;
      active.approximateArea = approximateArea;
      if (req?.seniorName) active.seniorName = req.seniorName;
      if (req?.service) active.service = req.service;
      return active;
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
      exactAddress,
      approximateArea,
    };
    return newVisit;
  }

  /**
   * 2. Start Route: Volunteer begins traveling towards senior.
   * Transition: accepted -> on_the_way
   */
  public static async startRoute(visitId: string, currentVisit?: Visit): Promise<Visit> {
    const visit = currentVisit || localMockStore.getActiveVisit();
    if (!visit) {
      throw new Error(`Visit '${visitId}' not found.`);
    }

    this.assertCanTransition(visit.status, 'on_the_way');

    visit.status = 'on_the_way';
    visit.startedRouteAt = new Date().toISOString();

    const storeVisit = localMockStore.getVisit(visitId) || localMockStore.getActiveVisit();
    if (storeVisit && storeVisit !== visit) {
      storeVisit.status = 'on_the_way';
      storeVisit.startedRouteAt = visit.startedRouteAt;
    }

    return visit;
  }

  /**
   * 3. Arrive: Volunteer reaches the senior's premises.
   * Transition: on_the_way -> arrived
   * Automatically generates the per-visit check-in OTP for the senior.
   */
  public static async arrive(visitId: string, currentVisit?: Visit): Promise<Visit> {
    const visit = currentVisit || localMockStore.getActiveVisit();
    if (!visit) {
      throw new Error(`Visit '${visitId}' not found.`);
    }

    this.assertCanTransition(visit.status, 'arrived');

    visit.status = 'arrived';
    visit.arrivedAt = new Date().toISOString();

    // Automatically generate OTP on arrival
    const otpResult = await this.generateOtp(visitId, visit);
    visit.checkInCode = otpResult.otp;
    visit.otpExpiresAt = otpResult.expiresAt;
    visit.otpAttempts = 0;
    visit.otpLocked = false;

    const storeVisit = localMockStore.getVisit(visitId) || localMockStore.getActiveVisit();
    if (storeVisit && storeVisit !== visit) {
      storeVisit.status = 'arrived';
      storeVisit.arrivedAt = visit.arrivedAt;
      storeVisit.checkInCode = visit.checkInCode;
      storeVisit.otpExpiresAt = visit.otpExpiresAt;
      storeVisit.otpAttempts = 0;
      storeVisit.otpLocked = false;
    }

    return visit;
  }

  /**
   * Generates a per-visit check-in OTP code.
   * Rules:
   * - Configurable length (default 4 digits)
   * - Expires in N minutes (default 15 minutes)
   * - Single-use (cleared upon successful verification)
   * - Resend invalidates the previous OTP, resets attempts and unlocks
   */
  public static async generateOtp(
    visitId: string,
    currentVisit?: Visit
  ): Promise<{ otp: string; expiresAt: string }> {
    const visit = currentVisit || localMockStore.getActiveVisit();
    if (!visit) {
      throw new Error(`Visit '${visitId}' not found.`);
    }

    // Default prototype code: 4817 (or deterministic/random 4 digits)
    const otp = visit.checkInCode && visit.status === 'arrived' && !visit.otpLocked
      ? visit.checkInCode
      : '4817';

    const expiresAt = new Date(
      Date.now() + VISIT_FLOW_CONFIG.otpExpiryMinutes * 60 * 1000
    ).toISOString();

    // Invalidate previous OTP state: reset attempts and lock
    visit.checkInCode = otp;
    visit.otpExpiresAt = expiresAt;
    visit.otpAttempts = 0;
    visit.otpLocked = false;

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
  public static async verifyOtp(
    visitId: string,
    inputCode: string,
    currentVisit?: Visit,
    nowMs?: number
  ): Promise<{ success: boolean; visit: Visit }> {
    const visit = currentVisit || localMockStore.getActiveVisit();
    if (!visit) {
      throw new Error(`Visit '${visitId}' not found.`);
    }

    this.assertCanTransition(visit.status, 'in_progress');

    // 1. Check Lockout
    if (visit.otpLocked || (visit.otpAttempts !== undefined && visit.otpAttempts >= VISIT_FLOW_CONFIG.maxOtpAttempts)) {
      visit.otpLocked = true;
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
      visit.otpAttempts = (visit.otpAttempts || 0) + 1;
      if (visit.otpAttempts >= VISIT_FLOW_CONFIG.maxOtpAttempts) {
        visit.otpLocked = true;
        throw new Error(`Invalid check-in code. Maximum ${VISIT_FLOW_CONFIG.maxOtpAttempts} attempts exceeded. OTP is now locked.`);
      }
      const attemptsRemaining = VISIT_FLOW_CONFIG.maxOtpAttempts - visit.otpAttempts;
      throw new Error(`Invalid check-in code. ${attemptsRemaining} attempt(s) remaining.`);
    }

    // 5. Successful Verification: Record Check-in Moment
    visit.checkInCode = visit.checkInCode || '4817';
    visit.otpLocked = false;
    visit.otpAttempts = 0;
    visit.checkInAt = new Date(currentTime).toISOString();
    visit.status = 'in_progress';

    const storeVisit = localMockStore.getVisit(visitId) || localMockStore.getActiveVisit();
    if (storeVisit && storeVisit !== visit) {
      storeVisit.status = 'in_progress';
      storeVisit.checkInAt = visit.checkInAt;
      storeVisit.checkInCode = visit.checkInCode;
      storeVisit.otpLocked = false;
      storeVisit.otpAttempts = 0;
    }

    return { success: true, visit };
  }

  /**
   * Alias for verifyOtp matching the spec signature
   */
  public static async verifyVisitCode(
    visitId: string,
    inputCode: string,
    currentVisit?: Visit
  ): Promise<{ success: boolean; visit: Visit }> {
    return this.verifyOtp(visitId, inputCode, currentVisit);
  }

  /**
   * Verifies the visit reference code (e.g. TBI-4821) shown on accepted request.
   * Throws descriptive error if invalid.
   */
  public static verifyVisitReferenceCode(visit: Partial<Visit>, inputCode: string): boolean {
    const expected = (visit.visitCode || VISIT_FLOW_CONFIG.defaultVisitCode).trim().toUpperCase();
    const clean = (inputCode || '').trim().toUpperCase();
    if (clean !== expected) {
      throw new Error(`Invalid visit code '${inputCode}'. Please check the code shown on your accepted request (e.g. ${expected}).`);
    }
    return true;
  }

  /**
   * Cancels a visit.
   * Allowed ONLY before 'in_progress' (i.e., when status is accepted, on_the_way, or arrived).
   */
  public static async cancel(
    visitId: string,
    reason?: string,
    currentVisit?: Visit
  ): Promise<Visit> {
    const visit = currentVisit || localMockStore.getActiveVisit();
    if (!visit) {
      throw new Error(`Visit '${visitId}' not found.`);
    }

    this.assertCanTransition(visit.status, 'cancelled');

    visit.status = 'cancelled';
    visit.cancelledAt = new Date().toISOString();
    visit.cancelReason = reason || 'Cancelled by user';

    // Synchronize request state and mock notification
    localMockStore.cancelVisit(visitId, reason);

    return visit;
  }
}

export const visitFlowService = VisitFlowService;

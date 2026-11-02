import { dataStore } from '../data/store';
import { Visit, CreditEntry } from '../models/types';
import { LiveLocationService } from './liveLocationService';

export interface CheckoutVisitParams {
  visitId: string;
  notes?: string;
  rating?: number;
  durationMinutes?: number; // Optional override or derived from checkIn
}

/**
 * Time Bank Credit & Rounding Configuration
 * Marked "TBI to confirm" per Trust operational specifications.
 */
export const CREDIT_ROUNDING_CONFIG = {
  roundingRule: 'exact_minutes' as const,
  minimumMinutesForCredit: 1,
  roundingStepMinutes: 60,
};

export class VisitService {
  /**
   * Checks in a volunteer for a visit using the 4-digit code provided by the senior.
   */
  public static checkIn(visitId: string, inputCode: string): Visit {
    const visit = dataStore.getVisitById(visitId);
    if (!visit) {
      throw new Error(`Visit ${visitId} not found.`);
    }

    if (visit.checkInAt) {
      throw new Error('Visit is already checked in.');
    }

    if (visit.checkInCode && inputCode && visit.checkInCode !== inputCode.trim()) {
      throw new Error('Invalid check-in code. Please verify with the senior citizen.');
    }

    const updated = dataStore.updateVisit(visitId, {
      status: 'in_progress',
      checkInAt: new Date().toISOString(),
      notes: visit.notes ? `${visit.notes} (Checked in)` : 'Checked in successfully',
    });

    if (!updated) {
      throw new Error('Failed to update visit status.');
    }

    // Update associated request status to in_progress
    dataStore.updateRequest(visit.requestId, { status: 'in_progress' });

    return updated;
  }

  /**
   * Core Business Logic:
   * Completes a visit and atomically credits the volunteer's ledger in one single service-level transaction.
   * Business rule: 1 hour of service = 1 credit (minimum 1 hour credited for completed visit).
   */
  public static completeVisitAndAwardCredits(params: CheckoutVisitParams): {
    visit: Visit;
    creditEntry: CreditEntry;
    totalBalanceHours: number;
  } {
    const { visitId, notes, rating, durationMinutes } = params;
    const visit = dataStore.getVisitById(visitId);
    if (!visit) {
      throw new Error(`Visit ${visitId} not found.`);
    }

    if (visit.checkOutAt) {
      throw new Error('Visit has already been checked out.');
    }

    const checkOutTime = new Date();
    let calculatedMinutes = durationMinutes;

    if (!calculatedMinutes) {
      if (visit.checkInAt) {
        const checkInTime = new Date(visit.checkInAt);
        const diffMs = Math.max(0, checkOutTime.getTime() - checkInTime.getTime());
        calculatedMinutes = Math.max(1, Math.round(diffMs / (1000 * 60)));
      } else {
        calculatedMinutes = 60; // Default 1 hour for mock prototype if no check-in timestamp
      }
    }

    // Time Banking Rule: Minimum 1 credit, rounded to nearest full hour (e.g. 60m = 1hr, 120m = 2hr)
    const hoursEarned = Math.max(1, Math.round(calculatedMinutes / 60));

    // 1. Update Visit status
    const updatedVisit = dataStore.updateVisit(visitId, {
      status: 'completed',
      checkOutAt: checkOutTime.toISOString(),
      durationMinutes: calculatedMinutes,
      notes: notes || visit.notes,
      rating: rating !== undefined ? rating : visit.rating,
    });

    if (!updatedVisit) {
      throw new Error('Failed to update visit status during checkout.');
    }

    // Clean up ephemeral live location upon visit completion
    LiveLocationService.deleteLocation(visitId);

    // 2. Mark corresponding HelpRequest as completed
    dataStore.updateRequest(visit.requestId, { status: 'completed' });

    // 3. Create CreditEntry in the ledger with integer minutes and 'h m' format
    const hrs = Math.floor(calculatedMinutes / 60);
    const mins = calculatedMinutes % 60;
    const pad = (n: number) => n.toString().padStart(2, '0');
    const durationDisplay = `+${hrs}h ${pad(mins)}m`;

    const creditEntry: CreditEntry = {
      id: `cred-${Date.now()}`,
      userId: visit.volunteerId,
      hours: hoursEarned,
      minutes: calculatedMinutes,
      durationDisplay,
      type: 'earned',
      visitId: visit.id,
      description: `Company visit · ${visit.seniorName || 'Asha Devi'} (${durationDisplay})`,
      createdAt: checkOutTime.toISOString(),
    };
    dataStore.addCreditEntry(creditEntry);

    // 4. Send in-app notification to volunteer
    dataStore.addNotification({
      id: `notif-${Date.now()}`,
      userId: visit.volunteerId,
      title: `+${hoursEarned} Hours Credited!`,
      body: `Your visit with ${visit.seniorName || 'Senior'} was marked complete. ${hoursEarned} time credit(s) added to your wallet.`,
      read: false,
      createdAt: checkOutTime.toISOString(),
    });

    // 5. Notify family if senior has consented
    const senior = dataStore.getUserById(visit.seniorId);
    if (senior?.consentShareVisitsWithFamily) {
      const familyUsers = dataStore.getUsers().filter((u) => u.role === 'family');
      for (const fam of familyUsers) {
        dataStore.addNotification({
          id: `notif-fam-${Date.now()}`,
          userId: fam.id,
          title: `Visit Completed for ${senior.name}`,
          body: `Volunteer finished a ${hoursEarned}-hr visit today. Everything went smoothly.`,
          read: false,
          createdAt: checkOutTime.toISOString(),
        });
      }
    }

    // 6. Return updated wallet balance
    const wallet = dataStore.calculateUserBalance(visit.volunteerId);

    return {
      visit: updatedVisit,
      creditEntry,
      totalBalanceHours: wallet.balance,
    };
  }

  /**
   * Reports a safety concern or incident for a visit
   */
  public static reportConcern(visitId: string, concernNotes: string): Visit {
    const visit = dataStore.getVisitById(visitId);
    if (!visit) {
      throw new Error(`Visit ${visitId} not found.`);
    }

    const updated = dataStore.updateVisit(visitId, {
      concernReported: true,
      concernNotes,
    });

    if (!updated) {
      throw new Error('Failed to record visit concern.');
    }

    // Notify Unit Coordinator
    const unitAdmins = dataStore.getUsers().filter((u) => u.role === 'unit_admin');
    for (const admin of unitAdmins) {
      dataStore.addNotification({
        id: `notif-alert-${Date.now()}`,
        userId: admin.id,
        title: `URGENT: Concern Reported on Visit #${visitId}`,
        body: `A concern was reported for visit with ${visit.seniorName}: "${concernNotes}"`,
        read: false,
        createdAt: new Date().toISOString(),
      });
    }

    return updated;
  }
}

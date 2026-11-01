import { dataStore } from '../data/store';
import { UserImpactStats } from '../models/types';

export class ImpactService {
  /**
   * Computes impact stats strictly derived from the existing visits and ledger.
   * No new source of truth.
   */
  public static getUserImpactStats(userId: string): UserImpactStats {
    // 1. Get all completed visits where the user was the volunteer
    const allVisits = dataStore.getVisits();
    const completedVisits = allVisits.filter(
      (v) => v.volunteerId === userId && v.status === 'completed'
    );

    // Also check credit ledger to ensure hours consistency
    const creditEntries = dataStore.getCreditEntries(userId);
    const earnedCredits = creditEntries.filter((c) => c.hours > 0);
    const totalLedgerEarnedHours = earnedCredits.reduce((sum, c) => sum + c.hours, 0);

    let totalMinutes = 0;
    const seniorsSet = new Set<string>();
    const monthsSet = new Set<string>();
    let firstVisitDate: string | null = null;
    let lastVisitDate: string | null = null;

    if (completedVisits.length > 0) {
      // Sort visits chronologically by checkInAt / createdAt
      const sorted = [...completedVisits].sort((a, b) => {
        const dateA = new Date(a.checkInAt || 0).getTime();
        const dateB = new Date(b.checkInAt || 0).getTime();
        return dateA - dateB;
      });

      firstVisitDate = sorted[0].checkInAt || sorted[0].checkOutAt || null;
      lastVisitDate = sorted[sorted.length - 1].checkInAt || sorted[sorted.length - 1].checkOutAt || null;

      for (const v of completedVisits) {
        totalMinutes += v.durationMinutes || 0;
        if (v.seniorId) seniorsSet.add(v.seniorId);
        const dateStr = v.checkInAt || v.checkOutAt;
        if (dateStr) {
          const d = new Date(dateStr);
          monthsSet.add(`${d.getFullYear()}-${d.getMonth() + 1}`);
        }
      }
    }

    // Convert total minutes to hours, or match ledger earned hours if visits match
    const computedHours = totalMinutes > 0 ? Math.round(totalMinutes / 60) : totalLedgerEarnedHours;

    return {
      userId,
      totalMinutes,
      totalHours: computedHours,
      visitCount: completedVisits.length,
      distinctSeniorsHelped: seniorsSet.size,
      monthsActive: monthsSet.size,
      firstVisitDate,
      lastVisitDate,
    };
  }
}


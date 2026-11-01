import { dataStore } from '../src/data/store';
import { AdminImpactService } from '../src/services/adminImpactService';
import { ImpactService } from '../src/services/impactService';
import { CreditService } from '../src/services/creditService';
import { VisitService } from '../src/services/visitService';

describe('Stage 13-4: Single Source of Truth Parity (Dashboard, Impact Report & Volunteer Wallets)', () => {
  beforeEach(() => {
    dataStore.reset();
  });

  describe('1. Baseline Parity between Dashboard Summary and Impact Report', () => {
    it('guarantees Jaipur unit totals in Impact Report agree with Dashboard Summary', () => {
      const summary = dataStore.getAdminSummary('unit-jaipur-1');
      const report = AdminImpactService.getAdminImpactReport({
        adminUnitId: 'unit-jaipur-1',
        isTrustAdmin: false,
      });

      // Both must agree on single source of truth
      expect(report.totals.totalHours).toBe(summary.hoursServed);
      expect(report.totals.totalVisits).toBe(summary.visitsThisMonth);

      // Verify baseline values
      expect(summary.hoursServed).toBe(138);
      expect(summary.visitsThisMonth).toBe(64);
      expect(report.totals.totalHours).toBe(138);
      expect(report.totals.totalVisits).toBe(64);
    });

    it('monthly trend and service breakdowns sum mathematically to total visits and hours', () => {
      const report = AdminImpactService.getAdminImpactReport({
        adminUnitId: 'unit-jaipur-1',
        isTrustAdmin: false,
      });

      // Monthly hours sum: 32 + 48 + 58 = 138 hours
      const sumTrendHours = report.monthlyTrend.reduce(
        (acc, m) => acc + (typeof m.hours === 'number' ? m.hours : 0),
        0
      );
      expect(sumTrendHours).toBe(138);

      // Monthly visits sum: 14 + 22 + 28 = 64 visits
      const sumTrendVisits = report.monthlyTrend.reduce(
        (acc, m) => acc + (typeof m.visits === 'number' ? m.visits : 0),
        0
      );
      expect(sumTrendVisits).toBe(64);

      // Service breakdown sum: 31 + 18 + 9 + 6 = 64 visits
      const sumServiceVisits = Object.values(report.visitsByService).reduce(
        (acc: number, cnt) => acc + (typeof cnt === 'number' ? cnt : 0),
        0
      );
      expect(sumServiceVisits).toBe(64);
    });
  });

  describe('2. Volunteer Wallet and Ledger Parity', () => {
    it('Riya (u-vol-1) wallet balance agrees with ledger entries and impact stats', () => {
      const wallet = CreditService.getWalletSummary('u-vol-1');
      const stats = ImpactService.getUserImpactStats('u-vol-1');

      // 6 completed visits: 2 + 3 + 3 + 4 + 3 + 3 = 18 hours (1080 minutes)
      expect(stats.totalHours).toBe(18);
      expect(stats.totalMinutes).toBe(1080);
      expect(stats.visitCount).toBe(6);
      expect(stats.distinctSeniorsHelped).toBe(4);

      // Wallet earned credits must match or account for earned hours
      const earnedCredits = dataStore
        .getCreditEntries('u-vol-1')
        .filter((c) => c.type === 'earned')
        .reduce((sum, c) => sum + c.hours, 0);

      expect(earnedCredits).toBe(stats.totalHours);
      expect(wallet.earnedHours).toBe(18);
      expect(wallet.balanceHours).toBe(12); // 18 earned - 6 spent (gifted/transferred)
    });
  });

  describe('3. Dynamic Check-Out Synchronous Increment (Single Source of Truth)', () => {
    it('completing a visit updates volunteer wallet, admin summary, and impact report in lockstep', () => {
      const initialSummary = dataStore.getAdminSummary('unit-jaipur-1');
      const initialReport = AdminImpactService.getAdminImpactReport({
        adminUnitId: 'unit-jaipur-1',
      });
      const initialWallet = CreditService.getWalletSummary('u-vol-1');

      // Complete in-progress visit vis-1 with 120 minutes (2 hours)
      const result = VisitService.completeVisitAndAwardCredits({
        visitId: 'vis-1',
        notes: 'Help with groceries and companionship',
        rating: 5,
        durationMinutes: 120,
      });

      expect(result.visit.status).toBe('completed');
      expect(result.creditEntry.hours).toBe(2);

      // 1. Volunteer wallet balance incremented by 2
      const updatedWallet = CreditService.getWalletSummary('u-vol-1');
      expect(updatedWallet.balanceHours).toBe(initialWallet.balanceHours + 2);
      expect(updatedWallet.earnedHours).toBe(initialWallet.earnedHours + 2);

      // 2. Admin dashboard summary incremented by 1 visit and 2 hours
      const updatedSummary = dataStore.getAdminSummary('unit-jaipur-1');
      expect(updatedSummary.visitsThisMonth).toBe(Number(initialSummary.visitsThisMonth) + 1);
      expect(updatedSummary.hoursServed).toBe(Number(initialSummary.hoursServed) + 2);

      // 3. Admin impact report incremented by 1 visit and 2 hours in exact agreement
      const updatedReport = AdminImpactService.getAdminImpactReport({
        adminUnitId: 'unit-jaipur-1',
      });
      expect(updatedReport.totals.totalVisits).toBe(updatedSummary.visitsThisMonth);
      expect(updatedReport.totals.totalHours).toBe(updatedSummary.hoursServed);
    });
  });

  describe('4. Privacy by Design: Small-Count Suppression across Impact Report', () => {
    it('masks counts between 1 and 4 as "<5" to prevent re-identification', () => {
      const report = AdminImpactService.getAdminImpactReport({
        adminUnitId: 'unit-jaipur-1',
        isTrustAdmin: false,
      });

      // Check unmet needs table
      report.unmetNeedsByPincode.forEach((item) => {
        if (typeof item.openRequests === 'number') {
          expect(item.openRequests === 0 || item.openRequests >= 5).toBe(true);
        } else {
          expect(item.openRequests).toBe('<5');
        }

        if (typeof item.verifiedVolunteers === 'number') {
          expect(item.verifiedVolunteers === 0 || item.verifiedVolunteers >= 5).toBe(true);
        } else {
          expect(item.verifiedVolunteers).toBe('<5');
        }
      });

      expect(report.unassignedRequests).toBe('<5');
    });
  });
});

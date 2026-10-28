import { dataStore } from '../src/data/store';
import { CreditService } from '../src/services/creditService';
import { VisitService } from '../src/services/visitService';

describe('Credit Ledger Service & Business Logic', () => {
  beforeEach(() => {
    // Reset data store to initial seed state before every test
    dataStore.reset();
  });

  describe('1. Wallet Balance Rule (Balance = Sum of Ledger Entries)', () => {
    it('accurately computes user wallet balance from credit ledger entries', () => {
      // In seed data: u-vol-1 has +2 (vis-2), +3 (vis-3), -1 (spent), +8 (carryforward) = 12 hrs
      const wallet = CreditService.getWalletSummary('u-vol-1');

      expect(wallet.balanceHours).toBe(12);
      expect(wallet.earnedHours).toBe(13); // 2 + 3 + 8 = 13
      expect(wallet.spentHours).toBe(1); // 1 hr spent
      expect(wallet.entries.length).toBe(4);
    });

    it('returns 0 balance for a user with no ledger entries', () => {
      const wallet = CreditService.getWalletSummary('u-new-user');
      expect(wallet.balanceHours).toBe(0);
      expect(wallet.earnedHours).toBe(0);
      expect(wallet.spentHours).toBe(0);
      expect(wallet.entries).toEqual([]);
    });
  });

  describe('2. Atomic Visit Check-Out & Credit Award', () => {
    it('atomically marks visit completed, updates request status, and adds credits in one service step', () => {
      const initialWallet = CreditService.getWalletSummary('u-vol-1');
      expect(initialWallet.balanceHours).toBe(12);

      // Seed visit vis-1 is currently in progress (checked in, not checked out)
      const result = VisitService.completeVisitAndAwardCredits({
        visitId: 'vis-1',
        notes: 'Great conversation and tea with Asha Devi.',
        rating: 5,
        durationMinutes: 120, // 2 hours
      });

      // 1. Visit is completed
      expect(result.visit.checkOutAt).toBeDefined();
      expect(result.visit.durationMinutes).toBe(120);
      expect(result.visit.rating).toBe(5);

      // 2. Request is marked completed
      const req = dataStore.getRequestById('req-1');
      expect(req?.status).toBe('completed');

      // 3. Exactly 2 hours credited to volunteer
      expect(result.creditEntry.hours).toBe(2);
      expect(result.creditEntry.type).toBe('earned');
      expect(result.creditEntry.visitId).toBe('vis-1');

      // 4. Wallet balance increases from 12 to 14
      expect(result.totalBalanceHours).toBe(14);
      const updatedWallet = CreditService.getWalletSummary('u-vol-1');
      expect(updatedWallet.balanceHours).toBe(14);

      // 5. In-app notification created for volunteer
      const notifs = dataStore.getNotifications('u-vol-1');
      const creditNotif = notifs.find((n) => n.title.includes('Hours Credited'));
      expect(creditNotif).toBeDefined();
    });

    it('rejects double check-out for the same visit', () => {
      // First check-out succeeds
      VisitService.completeVisitAndAwardCredits({
        visitId: 'vis-1',
        durationMinutes: 60,
      });

      // Second check-out must throw
      expect(() => {
        VisitService.completeVisitAndAwardCredits({
          visitId: 'vis-1',
          durationMinutes: 60,
        });
      }).toThrow('Visit has already been checked out.');
    });

    it('throws when checking out a non-existent visit', () => {
      expect(() => {
        VisitService.completeVisitAndAwardCredits({
          visitId: 'vis-non-existent',
          durationMinutes: 60,
        });
      }).toThrow('Visit vis-non-existent not found.');
    });
  });

  describe('3. Credit Gifting & Transfer Rules', () => {
    it('successfully transfers credits when user has sufficient balance', () => {
      const fromUserId = 'u-vol-1'; // 12 hours balance
      const toUserId = 'u-sen-1'; // Asha Devi

      const initialSender = CreditService.getWalletSummary(fromUserId);
      const initialReceiver = CreditService.getWalletSummary(toUserId);

      const giftResult = CreditService.giftCredits(fromUserId, toUserId, 3, 'Gift for mom');

      expect(giftResult.debitEntry.hours).toBe(-3);
      expect(giftResult.creditEntry.hours).toBe(3);
      expect(giftResult.newBalance).toBe(initialSender.balanceHours - 3);

      const updatedSender = CreditService.getWalletSummary(fromUserId);
      const updatedReceiver = CreditService.getWalletSummary(toUserId);

      expect(updatedSender.balanceHours).toBe(9);
      expect(updatedReceiver.balanceHours).toBe(initialReceiver.balanceHours + 3);
    });

    it('rejects gifting more credits than the available balance', () => {
      const fromUserId = 'u-vol-1'; // 12 hours
      expect(() => {
        CreditService.giftCredits(fromUserId, 'u-sen-1', 50);
      }).toThrow(/Insufficient time credits/);
    });

    it('rejects zero or negative gift amounts', () => {
      expect(() => {
        CreditService.giftCredits('u-vol-1', 'u-sen-1', 0);
      }).toThrow('Gift credit amount must be greater than 0.');

      expect(() => {
        CreditService.giftCredits('u-vol-1', 'u-sen-1', -2);
      }).toThrow('Gift credit amount must be greater than 0.');
    });
  });
});

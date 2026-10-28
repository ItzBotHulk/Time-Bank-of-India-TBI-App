import { dataStore } from '../data/store';
import { CreditEntry } from '../models/types';

export class CreditService {
  /**
   * Retrieves the wallet summary (balance, total earned, total spent, and history entries)
   * Rule: balance = sum of all credit entry hours.
   */
  public static getWalletSummary(userId: string) {
    const { balance, earned, spent } = dataStore.calculateUserBalance(userId);
    const entries = dataStore.getCreditEntries(userId);

    return {
      userId,
      balanceHours: balance,
      earnedHours: earned,
      spentHours: spent,
      entries,
    };
  }

  /**
   * Transfers time credits from one user to another (e.g. volunteer or family gifting credits to a senior).
   * Validates sufficient balance before deducting.
   */
  public static giftCredits(
    fromUserId: string,
    toUserId: string,
    hours: number,
    description?: string
  ): { debitEntry: CreditEntry; creditEntry: CreditEntry; newBalance: number } {
    if (hours <= 0) {
      throw new Error('Gift credit amount must be greater than 0.');
    }

    const { balance } = dataStore.calculateUserBalance(fromUserId);
    if (balance < hours) {
      throw new Error(`Insufficient time credits. Available: ${balance} hrs, Requested: ${hours} hrs.`);
    }

    const now = new Date().toISOString();
    const toUser = dataStore.getUserById(toUserId);
    const toUserName = toUser ? toUser.name : 'Senior';

    // 1. Debit from sender
    const debitEntry = dataStore.addCreditEntry({
      id: `cred-${Date.now()}-debit`,
      userId: fromUserId,
      hours: -hours,
      type: 'gift',
      description: description || `Gifted credits to ${toUserName}`,
      createdAt: now,
    });

    // 2. Credit to recipient
    const creditEntry = dataStore.addCreditEntry({
      id: `cred-${Date.now()}-credit`,
      userId: toUserId,
      hours: hours,
      type: 'gift',
      description: `Gift credits received from volunteer`,
      createdAt: now,
    });

    // Notify recipient
    dataStore.addNotification({
      id: `notif-${Date.now()}`,
      userId: toUserId,
      title: 'Time Credits Received',
      body: `You received ${hours} time credit(s) from a community member.`,
      read: false,
      createdAt: now,
    });

    const updated = dataStore.calculateUserBalance(fromUserId);
    return { debitEntry, creditEntry, newBalance: updated.balance };
  }
}

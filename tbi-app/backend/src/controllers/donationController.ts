import { Request, Response, NextFunction } from 'express';
import { dataStore } from '../data/store';
import { Donation } from '../models/types';

export class DonationController {
  public static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const { amount, method, donorName } = req.body;
      if (!amount || Number(amount) <= 0) {
        return res.status(400).json({
          success: false,
          error: { message: 'Valid donation amount is required.', statusCode: 400 },
        });
      }

      const receiptNo = `TBI-80G-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      const donation: Donation = {
        id: `don-${Date.now()}`,
        donorName: donorName || 'Generous Supporter',
        amount: Number(amount),
        method: method || 'upi',
        receiptNo,
        createdAt: new Date().toISOString(),
      };

      dataStore.createDonation(donation);

      res.status(201).json({
        success: true,
        message: 'Donation processed successfully [MOCK: No payment gateway charged]',
        data: donation,
      });
    } catch (err) {
      next(err);
    }
  }
}

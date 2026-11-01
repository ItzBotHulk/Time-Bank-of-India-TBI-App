import crypto from 'crypto';
import { dataStore } from '../data/store';
import { config } from '../config';
import { User } from '../models/types';

export class PinService {
  private static DUMMY_SALT = '0123456789abcdef0123456789abcdef';
  private static GENERIC_ERROR_MESSAGE = 'Incorrect PIN or phone number not found';

  /**
   * Sets a 4 to 6 digit security PIN for an authenticated user.
   * Hashes with Node crypto scrypt and a cryptographically random salt.
   * Never logs or returns the raw PIN.
   */
  public static setPin(userId: string, pin: string): { success: boolean; message: string } {
    if (!pin || typeof pin !== 'string' || !/^\d{4,6}$/.test(pin)) {
      const err: any = new Error('PIN must be between 4 and 6 numeric digits.');
      err.statusCode = 400;
      throw err;
    }

    const user = dataStore.getUserById(userId);
    if (!user) {
      const err: any = new Error(`User ${userId} not found.`);
      err.statusCode = 404;
      throw err;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(pin, salt, 64).toString('hex');

    dataStore.updateUser(userId, {
      pinHash: hash,
      pinSalt: salt,
      pinFailedCount: 0,
      pinLockedUntil: undefined,
    });

    return {
      success: true,
      message: 'Security PIN set successfully',
    };
  }

  /**
   * Removes security PIN for user.
   */
  public static removePin(userId: string): { success: boolean; message: string } {
    const user = dataStore.getUserById(userId);
    if (!user) {
      const err: any = new Error(`User ${userId} not found.`);
      err.statusCode = 404;
      throw err;
    }

    dataStore.updateUser(userId, {
      pinHash: undefined,
      pinSalt: undefined,
      pinFailedCount: 0,
      pinLockedUntil: undefined,
    });

    return {
      success: true,
      message: 'Security PIN removed successfully',
    };
  }

  /**
   * Logs in with phone and PIN using scrypt and constant-time comparison.
   * Enforces temporary lockout after max failed attempts.
   * Always returns the same generic error on invalid phone or pin.
   */
  public static loginWithPin(phone: string, pin: string): { token: string; user: Omit<User, 'pinHash' | 'pinSalt'> } {
    if (!phone || !pin) {
      const err: any = new Error(this.GENERIC_ERROR_MESSAGE);
      err.statusCode = 401;
      throw err;
    }

    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    const user = dataStore.getUsers().find((u) => u.phone.replace(/\D/g, '').slice(-10) === cleanPhone);

    // Dummy computation if user not found or has no PIN set to prevent timing enumeration
    if (!user || !user.pinHash || !user.pinSalt) {
      crypto.scryptSync(pin, this.DUMMY_SALT, 64);
      const err: any = new Error(this.GENERIC_ERROR_MESSAGE);
      err.statusCode = 401;
      throw err;
    }

    // Check if account is temporarily locked out
    if (user.pinLockedUntil) {
      const lockExpiry = new Date(user.pinLockedUntil).getTime();
      if (Date.now() < lockExpiry) {
        const err: any = new Error(this.GENERIC_ERROR_MESSAGE);
        err.statusCode = 401;
        err.code = 'PIN_LOCKED';
        err.lockedUntil = user.pinLockedUntil;
        throw err;
      } else {
        // Lock has expired; reset
        user.pinLockedUntil = undefined;
        user.pinFailedCount = 0;
      }
    }

    const calculatedHash = crypto.scryptSync(pin, user.pinSalt, 64).toString('hex');
    const storedBuf = Buffer.from(user.pinHash, 'hex');
    const calcBuf = Buffer.from(calculatedHash, 'hex');

    const isValid = storedBuf.length === calcBuf.length && crypto.timingSafeEqual(storedBuf, calcBuf);

    if (!isValid) {
      const failedCount = (user.pinFailedCount || 0) + 1;
      user.pinFailedCount = failedCount;

      if (failedCount >= config.pinMaxAttempts) {
        user.pinLockedUntil = new Date(Date.now() + config.pinLockoutDurationMs).toISOString();
        const err: any = new Error(this.GENERIC_ERROR_MESSAGE);
        err.statusCode = 401;
        err.code = 'PIN_LOCKED';
        err.lockedUntil = user.pinLockedUntil;
        throw err;
      }

      const err: any = new Error(this.GENERIC_ERROR_MESSAGE);
      err.statusCode = 401;
      throw err;
    }

    // Successful login: reset failed count and lockout
    user.pinFailedCount = 0;
    user.pinLockedUntil = undefined;

    const token = `mock-jwt-token-${user.id}-${Date.now()}`;
    const sanitizedUser = this.sanitizeUser(user);

    return { token, user: sanitizedUser };
  }

  public static sanitizeUser(user: User): Omit<User, 'pinHash' | 'pinSalt'> {
    const clone = { ...user };
    delete clone.pinHash;
    delete clone.pinSalt;
    return clone;
  }
}


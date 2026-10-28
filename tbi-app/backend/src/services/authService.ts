import { dataStore } from '../data/store';
import { User, UserRole } from '../models/types';

export class AuthService {
  /**
   * Generates mock OTP for any Indian phone number
   */
  public static sendOtp(phone: string): { message: string; mockOtp: string } {
    if (!phone || phone.length < 10) {
      throw new Error('Please enter a valid 10-digit mobile number.');
    }

    // In prototype, any 6 digits work, but we return 123456 as sample
    return {
      message: 'OTP sent successfully (MOCK: Accepts any 6 digits)',
      mockOtp: '123456',
    };
  }

  /**
   * Verifies OTP and returns user profile + mock token
   */
  public static verifyOtp(
    phone: string,
    otp: string,
    role?: UserRole
  ): { token: string; user: User } {
    if (!otp || otp.length !== 6) {
      throw new Error('Please enter a 6-digit OTP.');
    }

    // Match existing user by phone or create new prototype user
    let user = dataStore.getUsers().find((u) => u.phone.includes(phone.replace(/\D/g, '').slice(-10)));

    if (!user) {
      user = {
        id: `u-user-${Date.now()}`,
        name: role === 'senior' ? 'Asha Devi' : role === 'family' ? 'Family Member' : 'Riya Sharma',
        phone,
        role: role || 'volunteer',
        language: 'en',
        unitId: 'unit-jaipur-1',
        status: 'active',
        emergencyContacts: [
          { name: 'Emergency Contact', phone: '+91 98765 00001', relation: 'Family' },
        ],
      };
      dataStore.getUsers().push(user);
    }

    // In prototype, mock JWT token
    const token = `mock-jwt-token-${user.id}-${Date.now()}`;

    return { token, user };
  }
}

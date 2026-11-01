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
      const initialRole = role || 'volunteer';
      user = {
        id: `u-user-${Date.now()}`,
        name: initialRole === 'senior' ? 'Asha Devi' : initialRole === 'family' ? 'Family Member' : 'Riya Sharma',
        phone,
        role: initialRole,
        roles: ['senior', 'volunteer', 'family'].includes(initialRole) ? [initialRole as any] : [],
        activeRole: initialRole,
        pincode: '302015',
        locality: 'Bapu Nagar',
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

  /**
   * Switch mobile active role (senior | volunteer | family)
   * Admin roles can never be mobile roles.
   */
  public static switchActiveRole(userId: string, targetRole: string): User {
    if (['unit_admin', 'trust_admin', 'admin'].includes(targetRole)) {
      const err: any = new Error('Admin cannot be a mobile role.');
      err.statusCode = 400;
      throw err;
    }

    const user = dataStore.getUserById(userId);
    if (!user) {
      const err: any = new Error(`User ${userId} not found.`);
      err.statusCode = 404;
      throw err;
    }

    const userRoles = user.roles || (['senior', 'volunteer', 'family'].includes(user.role) ? [user.role as any] : []);
    if (!userRoles.includes(targetRole as any)) {
      const err: any = new Error(`User does not possess role: '${targetRole}'.`);
      err.statusCode = 400;
      throw err;
    }

    user.activeRole = targetRole as any;
    user.role = targetRole as any;
    dataStore.updateUser(userId, { activeRole: targetRole as any, role: targetRole as any });

    return user;
  }
}

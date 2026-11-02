import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  mockApiDelayMs: parseInt(process.env.MOCK_API_DELAY_MS || '200', 10),
  jwtSecret: process.env.JWT_SECRET || 'tbi_prototype_dev_secret_2026',
  // TBI Trust operational policies (Mock / Config values pending confirmation with TBI)
  // TODO: Confirm with TBI if time credits ever expire
  creditExpiryMonths: null,
  // TODO: Confirm with TBI if seniors require a minimum credit balance to request help
  seniorMinCreditBalanceRequired: false,
  // TODO: Confirm volunteer verification background check requirements with TBI
  volunteerVerificationRequired: true,

  // Stage 12-1: Verification Foundation Policies (Marked: TBI to confirm)
  // TBI to confirm: DigiLocker auto-verify for demo prototype
  digilockerAutoVerify: true,
  // TBI to confirm: Senior unverified requests marked awaiting verification and hidden from volunteers
  seniorVerificationGating: true,
  // TBI to confirm: Volunteers must be verified to accept requests
  volunteerVerificationGating: true,
  // TBI to confirm: PIN max failed attempts and lockout duration
  pinMaxAttempts: 5,
  pinLockoutDurationMs: 15 * 60 * 1000, // 15 minutes

  // Stage 14: Live Visits & Volunteer Location Policies (Marked: TBI to confirm)
  // TBI to confirm: Location sharing required during visits (default true)
  liveLocationSharingRequired: true,
  // TBI to confirm: Signal lost threshold seconds (default 120)
  liveLocationSignalLostSeconds: 120,
  // TBI to confirm: Overdue visit threshold minutes (default 15)
  liveLocationOverdueMinutes: 15,
  // Rate limit window for volunteer location updates in ms (default 2000ms = 2s)
  liveLocationRateLimitWindowMs: 2000,
};

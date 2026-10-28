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
};

import { Router } from 'express';
import { mockAuthMiddleware, requireRole } from '../middleware/auth';
import { AuthController } from '../controllers/authController';
import { RequestController } from '../controllers/requestController';
import { VisitController } from '../controllers/visitController';
import { VisitFlowController } from '../controllers/visitFlowController';
import { CreditController } from '../controllers/creditController';
import { NotificationController } from '../controllers/notificationController';
import { SosController } from '../controllers/sosController';
import { DonationController } from '../controllers/donationController';
import { AdminController } from '../controllers/adminController';
import { VerificationController } from '../controllers/verificationController';
import { GeoController } from '../controllers/geoController';
import { TrustedCircleController } from '../controllers/trustedCircleController';
import { ImpactController } from '../controllers/impactController';
import { LiveLocationController } from '../controllers/liveLocationController';

const router = Router();

// ==========================================
// 1. AUTHENTICATION (Mock OTP, PIN & Roles)
// ==========================================
router.post('/auth/otp', AuthController.sendOtp);
router.post('/auth/verify', AuthController.verifyOtp);
router.post('/auth/pin/set', mockAuthMiddleware, AuthController.setPin);
router.delete('/auth/pin', mockAuthMiddleware, AuthController.removePin);
router.post('/auth/pin/login', AuthController.loginWithPin);
router.get('/me', mockAuthMiddleware, AuthController.getMe);
router.patch('/me/consent', mockAuthMiddleware, AuthController.updateConsent);
router.post('/me/active-role', mockAuthMiddleware, AuthController.switchActiveRole);
router.post('/me/roles', mockAuthMiddleware, AuthController.addRole);
router.delete('/me/roles', mockAuthMiddleware, AuthController.removeRole);

// ==========================================
// 1A. TRUSTED CIRCLE
// ==========================================
router.get('/me/circle', mockAuthMiddleware, TrustedCircleController.getCircle);
router.post('/me/circle', mockAuthMiddleware, TrustedCircleController.addContact);
router.patch('/me/circle/:id', mockAuthMiddleware, TrustedCircleController.updateContact);
router.delete('/me/circle/:id', mockAuthMiddleware, TrustedCircleController.removeContact);

// ==========================================
// 1B. GEO DIRECTORY (Mock Pincode)
// ==========================================
router.get('/geo/pincode/:pin', GeoController.lookupPincode);

// ==========================================
// 1C. VERIFICATION (DigiLocker Demo & Manual Upload)
// ==========================================
router.post(
  '/verification/digilocker/start',
  mockAuthMiddleware,
  VerificationController.startDigiLocker
);
router.post(
  '/verification/digilocker/complete',
  mockAuthMiddleware,
  VerificationController.completeDigiLocker
);
router.post(
  '/verification/submit',
  mockAuthMiddleware,
  VerificationController.submit
);
router.get(
  '/verification/me',
  mockAuthMiddleware,
  VerificationController.getMe
);

// ==========================================
// 2. HELP REQUESTS
// ==========================================
router.get('/requests', mockAuthMiddleware, RequestController.getAll);
router.post(
  '/requests',
  mockAuthMiddleware,
  requireRole(['senior', 'family', 'unit_admin', 'trust_admin']),
  RequestController.create
);
router.get('/requests/:id', mockAuthMiddleware, RequestController.getById);
router.post(
  '/requests/:id/accept',
  mockAuthMiddleware,
  requireRole(['volunteer', 'unit_admin', 'trust_admin']),
  RequestController.accept
);
router.post(
  '/requests/:id/cancel',
  mockAuthMiddleware,
  RequestController.cancel
);

// ==========================================
// 3. VISITS & CHECK-IN / CHECK-OUT (STATE MACHINE & OTP)
// ==========================================
router.post(
  '/visits/:id/start-route',
  mockAuthMiddleware,
  requireRole(['volunteer', 'unit_admin', 'trust_admin']),
  VisitFlowController.startRoute
);
router.post(
  '/visits/:id/arrive',
  mockAuthMiddleware,
  requireRole(['volunteer', 'unit_admin', 'trust_admin']),
  VisitFlowController.arrive
);
router.get(
  '/visits/:id/otp',
  mockAuthMiddleware,
  VisitFlowController.getOtp
);
router.post(
  '/visits/:id/verify-otp',
  mockAuthMiddleware,
  requireRole(['volunteer', 'unit_admin', 'trust_admin']),
  VisitFlowController.verifyOtp
);
router.post(
  '/visits/:id/cancel',
  mockAuthMiddleware,
  requireRole(['senior', 'family', 'volunteer', 'unit_admin', 'trust_admin']),
  VisitFlowController.cancel
);
router.post(
  '/visits/:id/checkin',
  mockAuthMiddleware,
  requireRole(['volunteer', 'unit_admin', 'trust_admin']),
  VisitController.checkIn
);
router.post(
  '/visits/:id/checkout',
  mockAuthMiddleware,
  requireRole(['volunteer', 'unit_admin', 'trust_admin']),
  VisitController.checkOut
);
router.post('/visits/:id/rating', mockAuthMiddleware, VisitController.rate);
router.post('/visits/:id/concern', mockAuthMiddleware, VisitController.reportConcern);
router.post(
  '/visits/:id/location',
  mockAuthMiddleware,
  requireRole(['volunteer', 'unit_admin', 'trust_admin']),
  LiveLocationController.updateLocation
);

// ==========================================
// 4. TIME CREDIT LEDGER
// ==========================================
router.get('/credits', mockAuthMiddleware, CreditController.getWallet);
router.post('/credits/gift', mockAuthMiddleware, CreditController.gift);

// ==========================================
// 5. IN-APP NOTIFICATIONS
// ==========================================
router.get('/notifications', mockAuthMiddleware, NotificationController.getAll);
router.patch('/notifications/:id/read', mockAuthMiddleware, NotificationController.markAsRead);

// ==========================================
// 6. SOS EMERGENCY
// ==========================================
router.post('/sos', mockAuthMiddleware, SosController.trigger);

// ==========================================
// 7. DONATIONS (MOCK 80G RECEIPT)
// ==========================================
router.post('/donations', DonationController.create);

// ==========================================
// 8. ADMIN DASHBOARD & REPORTS
// ==========================================
router.get(
  '/admin/summary',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  AdminController.getSummary
);
router.get(
  '/admin/members',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  AdminController.getMembers
);
router.post(
  '/admin/members',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  AdminController.addMember
);
router.post(
  '/admin/members/batch',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  AdminController.importMembers
);
router.patch(
  '/admin/members/:id/status',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  AdminController.updateMemberStatus
);
router.get(
  '/admin/reports',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  AdminController.getReports
);

// ==========================================
// 8B. ADMIN VERIFICATION & RESET DEMO
// ==========================================
router.get(
  '/admin/verification',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  VerificationController.getAdminQueue
);
router.get(
  '/admin/verification/:id',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  VerificationController.getAdminRecordById
);
router.post(
  '/admin/verification/:id/document/:docId/reveal',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  VerificationController.revealDocument
);
router.post(
  '/admin/verification/:id/decision',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  VerificationController.makeDecision
);
router.get(
  '/admin/verification/:id/log',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  VerificationController.getLogs
);
// ==========================================
// 9. IMPACT, BADGES, CERTIFICATE & THANK-YOU NOTES (STAGE 13)
// ==========================================
router.get('/me/impact', mockAuthMiddleware, ImpactController.getImpact);
router.get('/me/badges', mockAuthMiddleware, ImpactController.getBadges);
router.get('/me/certificate', mockAuthMiddleware, ImpactController.getCertificate);
router.post('/me/certificate/request', mockAuthMiddleware, ImpactController.requestCertificate);

// Admin Certificate claim and verification routes
router.get(
  '/admin/certificates',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  ImpactController.getAdminCertificates
);
router.get(
  '/admin/certificates/:id',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  ImpactController.getAdminCertificateById
);
router.post(
  '/admin/certificates/:id/decision',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  ImpactController.decideCertificate
);
router.post(
  '/admin/certificates/:id/revoke',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  ImpactController.revokeCertificate
);
router.get('/admin/certificates/verify/:number', ImpactController.verifyCertificate);

router.post('/visits/:id/thank-you', mockAuthMiddleware, ImpactController.addThankYouNote);
router.get('/me/thank-you', mockAuthMiddleware, ImpactController.getVolunteerThankYouNotes);
router.patch('/thank-you/:id/hide', mockAuthMiddleware, ImpactController.hideThankYouNote);
router.get(
  '/admin/impact',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  ImpactController.getAdminImpactReport
);

// ==========================================
// 10. ADMIN LIVE VISITS & MAP (STAGE 14)
// ==========================================
router.get(
  '/admin/live-visits',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  LiveLocationController.getLiveVisits
);
router.post(
  '/admin/live-visits/:id/nudge',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  LiveLocationController.sendNudge
);
router.get(
  '/admin/live-visits/log',
  mockAuthMiddleware,
  requireRole(['unit_admin', 'trust_admin']),
  LiveLocationController.getAccessLogs
);

router.post('/admin/reset-demo', VerificationController.resetDemo);
router.post('/reset-demo', VerificationController.resetDemo);

export default router;

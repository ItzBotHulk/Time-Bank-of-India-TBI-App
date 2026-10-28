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

const router = Router();

// ==========================================
// 1. AUTHENTICATION (Mock OTP & Verification)
// ==========================================
router.post('/auth/otp', AuthController.sendOtp);
router.post('/auth/verify', AuthController.verifyOtp);
router.get('/me', mockAuthMiddleware, AuthController.getMe);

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

export default router;

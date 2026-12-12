import { Router } from 'express';
import authRoutes from './authRoutes.js';
import candidateRoutes from './candidateRoutes.js';
import interviewRoutes from './interviewRoutes.js';
import offerRoutes from './offerRoutes.js';
import reminderRoutes from './reminderRoutes.js';
import onboardingRoutes from './onboardingRoutes.js';
import employeeRoutes from './employeeRoutes.js';
import agencyRoutes from './agencyRoutes.js';
import referralRoutes from './referralRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import settingsRoutes from './settingsRoutes.js';
import ideaRoutes from './ideaRoutes.js';
import magazineRoutes from './magazineRoutes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'Alpha Elevators HRMS API',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/candidates', candidateRoutes);
router.use('/interviews', interviewRoutes);
router.use('/offers', offerRoutes);
router.use('/reminders', reminderRoutes);
router.use('/onboarding', onboardingRoutes);
router.use('/employees', employeeRoutes);
router.use('/agencies', agencyRoutes);
router.use('/referrals', referralRoutes);
router.use('/dashboards', dashboardRoutes);
router.use('/notifications', notificationRoutes);
router.use('/settings', settingsRoutes);
router.use('/ideas', ideaRoutes);
router.use('/magazines', magazineRoutes);

export default router;

import { Router } from 'express';
import {
  getAgencyDashboard,
  getEmployeeDashboard,
  getHRDashboard,
  getOnboardingDashboard,
  getRecruitmentReports,
} from '../controllers/dashboardController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.use(authenticate);

router.get('/hr', authorizeRoles(ROLES.HR), getHRDashboard);
router.get('/onboarding', authorizeRoles(ROLES.HR), getOnboardingDashboard);
router.get('/employee', authorizeRoles(ROLES.EMPLOYEE), getEmployeeDashboard);
router.get('/agency', authorizeRoles(ROLES.AGENCY), getAgencyDashboard);
router.get('/reports', authorizeRoles(ROLES.HR, ROLES.AGENCY), getRecruitmentReports);

export default router;

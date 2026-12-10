import { Router } from 'express';
import {
  getPublicBranding,
  getSettings,
  listAuditLogs,
  listEmailLogs,
  retryEmail,
  saveSettings,
  uploadCompanyLogo,
} from '../controllers/settingsController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';
import { uploadBrandingLogo } from '../services/storageService.js';

const router = Router();

// Public branding endpoint for login portals & onboarding form
router.get('/public/branding', getPublicBranding);

// HR-only system settings, email logs, and audit logs
router.use(authenticate, authorizeRoles(ROLES.HR));
router.get('/', getSettings);
router.put('/', saveSettings);
router.post('/logo', uploadBrandingLogo.single('logo'), uploadCompanyLogo);
router.get('/email-logs', listEmailLogs);
router.post('/email-logs/:id/retry', retryEmail);
router.get('/audit-logs', listAuditLogs);

export default router;

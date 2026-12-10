import { Router } from 'express';
import {
  approveOnboardingAndConvert,
  getPublicOnboarding,
  initiateOnboarding,
  listOnboardings,
  savePublicOnboarding,
  uploadPublicOnboardingDocument,
  verifyOnboardingDocument,
} from '../controllers/onboardingController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';
import { uploadOnboardingDoc } from '../services/storageService.js';

const router = Router();

// Public candidate endpoints authenticated by secure time-limited token
router.get('/public/:token', getPublicOnboarding);
router.put('/public/:token', savePublicOnboarding);
router.post(
  '/public/:token/documents/:docType',
  uploadOnboardingDoc.single('document'),
  uploadPublicOnboardingDocument
);

// HR-only onboarding management & conversion
router.use(authenticate, authorizeRoles(ROLES.HR));
router.get('/', listOnboardings);
router.post('/initiate', initiateOnboarding);
router.patch('/:id/documents/:docId/verify', verifyOnboardingDocument);
router.post('/:id/approve-convert', approveOnboardingAndConvert);

export default router;

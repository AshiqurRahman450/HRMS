import { Router } from 'express';
import {
  createAgency,
  getAgencyTermsPdf,
  getMyAgencyProfile,
  listAgencies,
  resetAgencyPassword,
  shareAgencyCredentials,
  updateAgency,
} from '../controllers/agencyController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';
import { uploadAgencyTerms } from '../services/storageService.js';

const router = Router();

router.use(authenticate);

router.get('/me', authorizeRoles(ROLES.AGENCY), getMyAgencyProfile);
router.get('/:id/terms-pdf', authorizeRoles(ROLES.HR, ROLES.AGENCY), getAgencyTermsPdf);
router.get('/', authorizeRoles(ROLES.HR), listAgencies);
router.post('/', authorizeRoles(ROLES.HR), uploadAgencyTerms.single('termsPdf'), createAgency);
router.put('/:id', authorizeRoles(ROLES.HR), uploadAgencyTerms.single('termsPdf'), updateAgency);
router.post('/:id/reset-password', authorizeRoles(ROLES.HR), resetAgencyPassword);
router.post('/:id/share-credentials', authorizeRoles(ROLES.HR), shareAgencyCredentials);

export default router;

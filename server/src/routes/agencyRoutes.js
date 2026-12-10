import { Router } from 'express';
import {
  createAgency,
  getMyAgencyProfile,
  listAgencies,
  updateAgency,
} from '../controllers/agencyController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.use(authenticate);

router.get('/me', authorizeRoles(ROLES.AGENCY), getMyAgencyProfile);
router.get('/', authorizeRoles(ROLES.HR), listAgencies);
router.post('/', authorizeRoles(ROLES.HR), createAgency);
router.put('/:id', authorizeRoles(ROLES.HR), updateAgency);

export default router;

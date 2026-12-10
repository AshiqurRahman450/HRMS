import { Router } from 'express';
import {
  createCandidate,
  getCandidateById,
  listCandidates,
  resolveDuplicate,
  updateCandidate,
  updateCandidateStage,
} from '../controllers/candidateController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';
import { uploadResume } from '../services/storageService.js';

const router = Router();

router.use(authenticate);

// All 3 portals can list & submit candidates, strictly scoped by role in controller
router.get('/', authorizeRoles(ROLES.HR, ROLES.AGENCY, ROLES.EMPLOYEE), listCandidates);
router.post(
  '/',
  authorizeRoles(ROLES.HR, ROLES.AGENCY, ROLES.EMPLOYEE),
  uploadResume.single('resume'),
  createCandidate
);
router.get('/:id', authorizeRoles(ROLES.HR, ROLES.AGENCY, ROLES.EMPLOYEE), getCandidateById);

// HR-only mutations
router.put('/:id', authorizeRoles(ROLES.HR), uploadResume.single('resume'), updateCandidate);
router.patch('/:id/stage', authorizeRoles(ROLES.HR), updateCandidateStage);
router.patch('/:id/resolve-duplicate', authorizeRoles(ROLES.HR), resolveDuplicate);

export default router;

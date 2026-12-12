import { Router } from 'express';
import {
  addEmployeeFollowUp,
  createIdea,
  getIdeaAudio,
  listAllIdeas,
  listMyIdeas,
  respondToIdea,
  shareIdeaWithManagement,
  updateManagementDecision,
} from '../controllers/ideaController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';
import { uploadIdeaVoice } from '../services/storageService.js';

const router = Router();

router.use(authenticate);

// Employee (and HR staff) submit ideas & view their own
router.post('/', authorizeRoles(ROLES.EMPLOYEE, ROLES.HR), uploadIdeaVoice.single('voiceNote'), createIdea);
router.get('/mine', authorizeRoles(ROLES.EMPLOYEE, ROLES.HR), listMyIdeas);
router.post('/:id/followup', authorizeRoles(ROLES.EMPLOYEE, ROLES.HR), addEmployeeFollowUp);

// Protected voice note stream (HR or owning Employee)
router.get('/:id/audio', authorizeRoles(ROLES.HR, ROLES.EMPLOYEE), getIdeaAudio);

// HR-only review, response, and Management escalation
router.get('/', authorizeRoles(ROLES.HR), listAllIdeas);
router.post('/:id/respond', authorizeRoles(ROLES.HR), respondToIdea);
router.post('/:id/share-management', authorizeRoles(ROLES.HR), shareIdeaWithManagement);
router.patch('/:id/management-feedback', authorizeRoles(ROLES.HR), updateManagementDecision);

export default router;

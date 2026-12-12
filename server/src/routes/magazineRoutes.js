import { Router } from 'express';
import {
  createMagazine,
  deleteMagazine,
  getMagazineById,
  listMagazines,
  previewAutoGenerate,
  publishMagazine,
  toggleReaction,
  unpublishMagazine,
  updateMagazine,
} from '../controllers/magazineController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';
import { uploadMagazineCover } from '../services/storageService.js';

const router = Router();

router.use(authenticate);

// HR Magazine Auto-Generator & Publishing Studio
router.post('/generate-preview', authorizeRoles(ROLES.HR), previewAutoGenerate);
router.post('/', authorizeRoles(ROLES.HR), uploadMagazineCover.single('coverImage'), createMagazine);
router.put('/:id', authorizeRoles(ROLES.HR), uploadMagazineCover.single('coverImage'), updateMagazine);
router.post('/:id/publish', authorizeRoles(ROLES.HR), publishMagazine);
router.post('/:id/unpublish', authorizeRoles(ROLES.HR), unpublishMagazine);
router.delete('/:id', authorizeRoles(ROLES.HR), deleteMagazine);

// Shared Read & Engagement (RBAC enforced in controller: employees see Published only)
router.get('/', authorizeRoles(ROLES.HR, ROLES.EMPLOYEE), listMagazines);
router.get('/:id', authorizeRoles(ROLES.HR, ROLES.EMPLOYEE), getMagazineById);
router.post('/:id/react', authorizeRoles(ROLES.HR, ROLES.EMPLOYEE), toggleReaction);

export default router;

import { Router } from 'express';
import {
  listInterviews,
  scheduleInterview,
  updateInterview,
} from '../controllers/interviewController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.use(authenticate);

router.get('/', authorizeRoles(ROLES.HR, ROLES.AGENCY, ROLES.EMPLOYEE), listInterviews);
router.post('/', authorizeRoles(ROLES.HR), scheduleInterview);
router.put('/:id', authorizeRoles(ROLES.HR), updateInterview);

export default router;

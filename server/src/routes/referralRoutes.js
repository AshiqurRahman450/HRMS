import { Router } from 'express';
import { listReferrals, updateReferralReward } from '../controllers/referralController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.use(authenticate);

router.get('/', authorizeRoles(ROLES.HR, ROLES.EMPLOYEE), listReferrals);
router.patch('/:id/reward', authorizeRoles(ROLES.HR), updateReferralReward);

export default router;

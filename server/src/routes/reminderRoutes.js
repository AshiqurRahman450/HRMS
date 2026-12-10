import { Router } from 'express';
import {
  createManualReminder,
  listReminders,
  runReminderCheckNow,
  takeReminderAction,
} from '../controllers/reminderController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.use(authenticate, authorizeRoles(ROLES.HR));

router.get('/', listReminders);
router.post('/', createManualReminder);
router.post('/check-now', runReminderCheckNow);
router.post('/:id/action', takeReminderAction);

export default router;

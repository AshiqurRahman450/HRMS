import { Router } from 'express';
import {
  createEmployeeManual,
  exportEmployeesMaster,
  getEmployeeById,
  getMyEmployeeProfile,
  listEmployees,
  updateEmployee,
} from '../controllers/employeeController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.use(authenticate);

// Employee can view ONLY their own profile
router.get('/me', authorizeRoles(ROLES.EMPLOYEE), getMyEmployeeProfile);

// HR manages all employee records & EMP Master export
router.get('/export', authorizeRoles(ROLES.HR), exportEmployeesMaster);
router.get('/', authorizeRoles(ROLES.HR), listEmployees);
router.post('/', authorizeRoles(ROLES.HR), createEmployeeManual);
router.get('/:id', authorizeRoles(ROLES.HR), getEmployeeById);
router.put('/:id', authorizeRoles(ROLES.HR), updateEmployee);

export default router;

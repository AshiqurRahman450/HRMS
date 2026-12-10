import { Router } from 'express';
import {
  approveAndSendOffer,
  createOffer,
  downloadOfferPdf,
  listOffers,
  recordOfferAcceptance,
  updateOffer,
} from '../controllers/offerController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.use(authenticate);

router.get('/', authorizeRoles(ROLES.HR, ROLES.AGENCY), listOffers);
router.post('/', authorizeRoles(ROLES.HR), createOffer);
router.put('/:id', authorizeRoles(ROLES.HR), updateOffer);
router.post('/:id/approve-send', authorizeRoles(ROLES.HR), approveAndSendOffer);
router.post('/:id/acceptance', authorizeRoles(ROLES.HR), recordOfferAcceptance);
router.get('/:id/pdf', authorizeRoles(ROLES.HR, ROLES.AGENCY), downloadOfferPdf);

export default router;

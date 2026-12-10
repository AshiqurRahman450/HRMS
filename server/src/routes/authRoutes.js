import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  activateAccount,
  changePassword,
  forgotPassword,
  getMe,
  login,
  resetPassword,
  updateProfile,
  verifyActivationToken,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  validateBody,
} from '../validators/schemas.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
});

router.post('/login', authLimiter, validateBody(loginSchema), login);
router.post('/forgot-password', authLimiter, validateBody(forgotPasswordSchema), forgotPassword);
router.post('/reset-password/:token', authLimiter, validateBody(resetPasswordSchema), resetPassword);
router.get('/activate/:token', verifyActivationToken);
router.post('/activate/:token', authLimiter, activateAccount);

router.get('/me', authenticate, getMe);
router.put('/profile', authenticate, updateProfile);
router.put('/change-password', authenticate, validateBody(changePasswordSchema), changePassword);

export default router;

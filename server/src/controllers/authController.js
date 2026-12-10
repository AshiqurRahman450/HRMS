import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler, normalizeEmail } from '../utils/helpers.js';
import { logAudit } from '../services/auditService.js';
import { sendEmail } from '../services/emailService.js';

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    designation: user.designation,
    department: user.department,
    isActive: user.isActive,
    isActivated: user.isActivated,
    employeeRef: user.employeeRef,
    agencyRef: user.agencyRef,
    lastLoginAt: user.lastLoginAt,
  };
}

export const login = asyncHandler(async (req, res) => {
  const { email, password, portal } = req.body;
  const normalized = normalizeEmail(email);

  const user = await User.findOne({ email: normalized })
    .select('+passwordHash')
    .populate('employeeRef', 'employeeId fullName designation department status dateOfJoining workLocation')
    .populate('agencyRef', 'agencyCode name contactPerson status allowSalaryDocumentView');

  if (!user) {
    throw new AppError('Invalid email address or password.', 401);
  }
  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact Alpha Elevators HR.', 403);
  }
  if (!user.isActivated) {
    throw new AppError('Your account is not yet activated. Please use the activation link sent to your email.', 403);
  }

  // Enforce strict portal separation
  if (portal && user.role !== portal) {
    const portalLabels = { hr: 'HR Administration', employee: 'Employee', agency: 'Recruitment Agency' };
    throw new AppError(
      `Access denied for the ${portalLabels[portal]} Portal. Please sign in through the ${portalLabels[user.role]} Portal.`,
      403
    );
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email address or password.', 401);
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user);

  await logAudit({
    req,
    user,
    action: 'LOGIN',
    resourceType: 'Auth',
    resourceId: user._id,
    details: { portal: portal || user.role },
  });

  res.json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('employeeRef')
    .populate('agencyRef');

  res.json({
    success: true,
    user: sanitizeUser(user),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const user = await User.findById(req.user._id);
  if (name) user.name = name.trim();
  if (phone !== undefined) user.phone = String(phone).trim();
  await user.save();

  if (user.employeeRef) {
    await Employee.findByIdAndUpdate(user.employeeRef, {
      ...(name ? { fullName: name.trim() } : {}),
      ...(phone !== undefined ? { mobile: String(phone).trim() } : {}),
    });
  }

  await logAudit({
    req,
    action: 'UPDATE_PROFILE',
    resourceType: 'User',
    resourceId: user._id,
  });

  res.json({ success: true, user: sanitizeUser(user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  const ok = await user.comparePassword(currentPassword);
  if (!ok) {
    throw new AppError('Current password is incorrect.', 400);
  }

  user.passwordHash = await User.hashPassword(newPassword);
  await user.save();

  await logAudit({
    req,
    action: 'CHANGE_PASSWORD',
    resourceType: 'Auth',
    resourceId: user._id,
  });

  res.json({ success: true, message: 'Password updated successfully.' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const normalized = normalizeEmail(req.body.email);
  const user = await User.findOne({ email: normalized });

  // Always return generic success message to prevent user enumeration
  if (!user) {
    return res.json({
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent.',
    });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  await user.save();

  const resetUrl = `${env.CLIENT_URL}/reset-password/${rawToken}`;

  await sendEmail({
    to: user.email,
    subject: 'Password Reset Request – Alpha Elevators HRMS',
    templateKey: 'password_reset',
    htmlBody: `
      <p>Dear ${user.name},</p>
      <p>We received a request to reset your Alpha Elevators HRMS password.</p>
      <p><a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#0F2942;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:bold;">Reset Password</a></p>
      <p>Or copy this URL: ${resetUrl}</p>
      <p>This link will expire in 1 hour. If you did not request this, you can safely ignore this email.</p>
    `,
    triggeredBy: user._id,
  });

  await logAudit({
    req,
    user,
    action: 'FORGOT_PASSWORD_REQUEST',
    resourceType: 'Auth',
    resourceId: user._id,
  });

  res.json({
    success: true,
    message: 'If an account with that email exists, a password reset link has been sent.',
    ...(env.NODE_ENV === 'development' ? { devResetToken: rawToken } : {}),
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+passwordHash +resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new AppError('Password reset link is invalid or has expired.', 400);
  }

  user.passwordHash = await User.hashPassword(password);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  await logAudit({
    req,
    user,
    action: 'RESET_PASSWORD',
    resourceType: 'Auth',
    resourceId: user._id,
  });

  res.json({ success: true, message: 'Password reset successful. You may now sign in.' });
});

export const verifyActivationToken = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    activationToken: hashedToken,
    activationExpires: { $gt: new Date() },
  })
    .select('name email designation department role employeeRef')
    .populate('employeeRef', 'employeeId candidateIdRef designation department dateOfJoining');

  if (!user) {
    throw new AppError('Account activation link is invalid or has expired.', 400);
  }

  res.json({ success: true, account: user });
});

export const activateAccount = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  if (!password || String(password).length < 8) {
    throw new AppError('Please choose a password with at least 8 characters.', 400);
  }

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    activationToken: hashedToken,
    activationExpires: { $gt: new Date() },
  }).select('+passwordHash +activationToken +activationExpires');

  if (!user) {
    throw new AppError('Account activation link is invalid or has expired.', 400);
  }

  user.passwordHash = await User.hashPassword(password);
  user.isActivated = true;
  user.isActive = true;
  user.activationToken = undefined;
  user.activationExpires = undefined;
  await user.save();

  await logAudit({
    req,
    user,
    action: 'ACTIVATE_EMPLOYEE_ACCOUNT',
    resourceType: 'User',
    resourceId: user._id,
  });

  res.json({
    success: true,
    message: 'Your Alpha Elevators Employee account is now activated. You can log in via the Employee Portal.',
    email: user.email,
  });
});

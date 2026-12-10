import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../utils/helpers.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  let token = '';
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (req.query?.token && req.method === 'GET') {
    // Allow signed token query param strictly for inline PDF preview/download links
    token = String(req.query.token);
  }

  if (!token) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new AppError('Session expired or invalid token. Please log in again.', 401);
  }

  const user = await User.findById(decoded.id)
    .populate('employeeRef', 'employeeId fullName designation department status')
    .populate('agencyRef', 'agencyCode name status allowSalaryDocumentView');

  if (!user || !user.isActive) {
    throw new AppError('Account is inactive or no longer exists.', 401);
  }

  req.user = user;
  next();
});

export function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Forbidden: You do not have permission to perform this action.', 403));
    }
    next();
  };
}

import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../modules/users/user.model.js';
import { AppError } from './error.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Require a valid HTTP-only accessToken cookie and active user account.
 */
export const verifyJWT = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.accessToken;
  if (!token) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
  } catch {
    throw new AppError('Invalid or expired access token', 401, 'TOKEN_EXPIRED');
  }

  const user = await User.findById(decoded.sub).select('-passwordHash');
  if (!user) {
    throw new AppError('User account no longer exists', 401, 'UNAUTHORIZED');
  }

  if (user.isActive === false || user.accountStatus !== 'active') {
    throw new AppError('Your account has been suspended', 403, 'ACCOUNT_SUSPENDED');
  }

  req.user = user;
  next();
});

export const authenticate = verifyJWT;

/**
 * Attach req.user if a valid accessToken cookie is present; otherwise continue anonymously.
 */
export const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.accessToken;
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
    const user = await User.findById(decoded.sub).select('-passwordHash');
    if (user && user.accountStatus === 'active') {
      req.user = user;
    }
  } catch {
    // Ignore invalid/expired token for optional auth
  }
  next();
});

/**
 * Enforce role-based authorization on protected routes.
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403, 'FORBIDDEN'));
    }
    return next();
  };
}

export const authorizeRoles = requireRole;

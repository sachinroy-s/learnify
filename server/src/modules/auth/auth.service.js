import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../middleware/error.middleware.js';
import { sendEmail } from '../../utils/email.js';
import { User } from '../users/user.model.js';

const BCRYPT_ROUNDS = env.NODE_ENV === 'test' ? 6 : 12;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function signAccessToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });
}

function signRefreshToken(user) {
  return jwt.sign({ sub: user._id.toString() }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  });
}

export function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    headline: user.headline,
    bio: user.bio,
    socialLinks: user.socialLinks,
    accountStatus: user.accountStatus,
    isActive: user.isActive ?? true,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  };
}

async function issueTokens(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save({ validateBeforeSave: false });
  return { accessToken, refreshToken };
}

export async function registerUser({ name, email, password, role = 'student', headline = '' }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const verificationToken = crypto.randomBytes(32).toString('hex');
  const assignedRole = role === 'teacher' || role === 'instructor' ? 'teacher' : 'student';

  const user = await User.create({
    name,
    email,
    passwordHash,
    role: assignedRole,
    headline,
    emailVerificationTokenHash: hashToken(verificationToken),
    emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const verifyUrl = `${env.CLIENT_URL}/verify-email?token=${verificationToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Verify your Learnify account',
    text: `Welcome to Learnify, ${user.name}! Verify your email here: ${verifyUrl}`,
    html: `<p>Welcome to Learnify, <strong>${user.name}</strong>!</p><p>Please verify your email by clicking <a href="${verifyUrl}">Verify Email</a>.</p>`,
  });

  const tokens = await issueTokens(user);
  return { user: sanitizeUser(user), ...tokens };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (user.isActive === false || user.accountStatus !== 'active') {
    throw new AppError('Your account has been suspended', 403, 'ACCOUNT_SUSPENDED');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const tokens = await issueTokens(user);
  return { user: sanitizeUser(user), ...tokens };
}

export async function refreshSession(refreshToken) {
  if (!refreshToken) {
    throw new AppError('Refresh token missing', 401, 'UNAUTHORIZED');
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401, 'UNAUTHORIZED');
  }

  const user = await User.findById(decoded.sub).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(refreshToken)) {
    throw new AppError('Refresh token revoked or invalid', 401, 'UNAUTHORIZED');
  }

  if (user.isActive === false || user.accountStatus !== 'active') {
    throw new AppError('Your account has been suspended', 403, 'ACCOUNT_SUSPENDED');
  }

  const tokens = await issueTokens(user);
  return { user: sanitizeUser(user), ...tokens };
}

export async function devLoginByRole(role) {
  if (env.NODE_ENV === 'production') {
    throw new AppError('Dev login is disabled in production', 403, 'FORBIDDEN');
  }

  const emailMap = {
    admin: env.DEV_ADMIN_EMAIL,
    teacher: env.DEV_TEACHER_EMAIL,
    student: env.DEV_STUDENT_EMAIL,
  };
  const email = emailMap[role];
  if (!email) {
    throw new AppError('Invalid dev role', 400, 'VALIDATION_ERROR');
  }

  const user = await User.findOne({ email });
  if (!user) {
    throw new AppError('Dev account not seeded yet. Run npm run seed.', 404, 'USER_NOT_FOUND');
  }
  if (user.isActive === false || user.accountStatus !== 'active') {
    throw new AppError('Your account has been suspended', 403, 'ACCOUNT_SUSPENDED');
  }

  const tokens = await issueTokens(user);
  return { user: sanitizeUser(user), ...tokens };
}

export async function logoutUser(userId) {
  if (userId) {
    await User.findByIdAndUpdate(userId, { refreshTokenHash: null });
  }
}

export async function verifyEmailToken(token) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationTokenHash');

  if (!user) {
    throw new AppError('Verification token is invalid or expired', 400, 'INVALID_TOKEN');
  }

  user.emailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpires = undefined;
  await user.save({ validateBeforeSave: false });

  return sanitizeUser(user);
}

export async function requestPasswordReset(email) {
  const user = await User.findOne({ email });
  if (!user) {
    // Prevent email enumeration
    return;
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.passwordResetTokenHash = hashToken(resetToken);
  user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${resetToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Reset your Learnify password',
    text: `Reset your password (valid for 15 minutes): ${resetUrl}`,
    html: `<p>Click <a href="${resetUrl}">Reset Password</a> to set a new password. This link expires in 15 minutes.</p>`,
  });
}

export async function resetUserPassword({ token, password }) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetTokenHash');

  if (!user) {
    throw new AppError('Password reset token is invalid or expired', 400, 'INVALID_TOKEN');
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  user.refreshTokenHash = null;
  await user.save();
}

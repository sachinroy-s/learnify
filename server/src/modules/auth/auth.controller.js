import { env } from '../../config/env.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/apiResponse.js';
import * as authService from './auth.service.js';

const isProd = env.NODE_ENV === 'production';

function getCookieOptions(maxAgeMs, path = '/') {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: maxAgeMs,
    path,
  };
}

function setAuthCookies(res, accessToken, refreshToken) {
  res.cookie('accessToken', accessToken, getCookieOptions(15 * 60 * 1000, '/'));
  res.cookie('refreshToken', refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000, '/api/v1/auth/refresh'));
}

function clearAuthCookies(res) {
  res.clearCookie('accessToken', getCookieOptions(0, '/'));
  res.clearCookie('refreshToken', getCookieOptions(0, '/api/v1/auth/refresh'));
}

export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.registerUser(req.body);
  setAuthCookies(res, accessToken, refreshToken);
  return sendResponse(res, {
    statusCode: 201,
    message: 'Registration successful. Please verify your email.',
    data: { user },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.loginUser(req.body);
  setAuthCookies(res, accessToken, refreshToken);
  return sendResponse(res, {
    message: 'Logged in successfully',
    data: { user },
  });
});

export const devLogin = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.devLoginByRole(req.body.role);
  setAuthCookies(res, accessToken, refreshToken);
  return sendResponse(res, {
    message: 'Dev login successful',
    data: { user },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.refreshSession(
    req.cookies?.refreshToken
  );
  setAuthCookies(res, accessToken, refreshToken);
  return sendResponse(res, {
    message: 'Session refreshed',
    data: { user },
  });
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logoutUser(req.user?._id);
  clearAuthCookies(res);
  return sendResponse(res, {
    message: 'Logged out successfully',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  return sendResponse(res, {
    message: 'Authenticated user fetched',
    data: { user: authService.sanitizeUser(req.user) },
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await authService.verifyEmailToken(req.body.token);
  return sendResponse(res, {
    message: 'Email verified successfully',
    data: { user },
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.requestPasswordReset(req.body.email);
  return sendResponse(res, {
    message: 'If an account with that email exists, a reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetUserPassword(req.body);
  clearAuthCookies(res);
  return sendResponse(res, {
    message: 'Password reset successful. Please log in with your new password.',
  });
});

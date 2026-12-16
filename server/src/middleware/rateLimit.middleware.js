import rateLimit from 'express-rate-limit';

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, please try again shortly.',
    code: 'RATE_LIMITED',
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again in 15 minutes.',
    code: 'AUTH_RATE_LIMITED',
  },
});

const userKeyGenerator = (req) =>
  req.user?._id ? `user:${req.user._id.toString()}` : `ip:${req.ip || 'unknown'}`;

export const youtubeImportMinuteLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  keyGenerator: userKeyGenerator,
  validate: false,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many imports, please wait a minute.',
    code: 'YOUTUBE_IMPORT_RATE_LIMITED',
  },
});

export const youtubeImportDailyLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  max: 20,
  keyGenerator: userKeyGenerator,
  validate: false,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Daily import limit reached (20 imports per day). Please try again tomorrow.',
    code: 'YOUTUBE_IMPORT_DAILY_LIMIT',
  },
});

export const pdfDownloadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  keyGenerator: userKeyGenerator,
  validate: false,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many document downloads, please wait a minute.',
    code: 'PDF_DOWNLOAD_RATE_LIMITED',
  },
});

export const lessonProgressLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  keyGenerator: userKeyGenerator,
  validate: false,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many progress updates, please wait a moment.',
    code: 'PROGRESS_RATE_LIMITED',
  },
});

export const razorpayOrderLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  keyGenerator: userKeyGenerator,
  validate: false,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many payment order attempts, please wait a minute.',
    code: 'PAYMENT_ORDER_RATE_LIMITED',
  },
});

export const razorpayVerifyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  keyGenerator: userKeyGenerator,
  validate: false,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many payment verification attempts, please wait a minute.',
    code: 'PAYMENT_VERIFY_RATE_LIMITED',
  },
});

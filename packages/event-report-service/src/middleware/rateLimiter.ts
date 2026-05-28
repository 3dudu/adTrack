import rateLimit from 'express-rate-limit';

export const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 429, message: 'Server busy, try later' },
});

export const ipLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 500,
  keyGenerator: (req) => req.ip || 'unknown',
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 429, message: 'Too many requests from this IP' },
});

export const keyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 3000,
  keyGenerator: (req) => (req.headers['x-api-key'] as string) || 'anonymous',
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 429, message: 'API key rate limit exceeded' },
});

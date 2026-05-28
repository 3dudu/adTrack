import rateLimit from 'express-rate-limit';

// Global rate limit — protects the service from total overload
export const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 429, message: 'Server busy, try later' },
});

// Per-IP rate limit — prevents a single source from overwhelming
export const ipLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 1000,
  keyGenerator: (req) => req.ip || 'unknown',
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 429, message: 'Too many requests from this IP' },
});

// Per-API-Key rate limit — allocates quota by caller
export const keyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5000,
  keyGenerator: (req) => (req.headers['x-api-key'] as string) || 'anonymous',
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 429, message: 'API key rate limit exceeded' },
});

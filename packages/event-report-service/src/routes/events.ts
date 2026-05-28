import { Router } from 'express';
import { ipLimiter, keyLimiter } from '../middleware/rateLimiter';
import { validate, gameEventSchema } from '../middleware/validate';
import * as eventService from '../services/eventService';

const router = Router();

router.use(ipLimiter);
router.use(keyLimiter);

// POST /api/v1/events — report a game event
router.post('/api/v1/events', validate(gameEventSchema), async (req, res, next) => {
  try {
    const result = await eventService.processEvent(req.body);
    res.json({ code: 0, message: 'ok', data: result });
  } catch (err) {
    next(err);
  }
});

export default router;

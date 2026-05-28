import { Router } from 'express';
import * as statsService from '../services/statsService';

const router = Router();

router.get('/api/v1/stats/attribution', async (req, res, next) => {
  try {
    const filters = {
      game_id: req.query.game_id ? Number(req.query.game_id) : undefined,
      start_date: req.query.start_date as string | undefined,
      end_date: req.query.end_date as string | undefined,
    };
    const data = await statsService.attributionStats(filters);
    res.json({ code: 0, message: 'ok', data });
  } catch (err) { next(err); }
});

router.get('/api/v1/stats/events', async (req, res, next) => {
  try {
    const filters = {
      game_id: req.query.game_id ? Number(req.query.game_id) : undefined,
      start_date: req.query.start_date as string | undefined,
      end_date: req.query.end_date as string | undefined,
    };
    const data = await statsService.eventStats(filters);
    res.json({ code: 0, message: 'ok', data });
  } catch (err) { next(err); }
});

export default router;

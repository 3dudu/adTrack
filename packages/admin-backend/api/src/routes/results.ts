import { Router } from 'express';
import * as resultService from '../services/resultService';

const router = Router();

router.get('/api/v1/attribution-results', async (req, res, next) => {
  try {
    const filters = {
      game_id: req.query.game_id ? Number(req.query.game_id) : undefined,
      channel_id: req.query.channel_id ? Number(req.query.channel_id) : undefined,
      callback_status: req.query.callback_status as string | undefined,
      page: req.query.page ? Number(req.query.page) : undefined,
      page_size: req.query.page_size ? Number(req.query.page_size) : undefined,
    };
    const data = await resultService.query(filters);
    res.json({ code: 0, message: 'ok', data });
  } catch (err) { next(err); }
});

export default router;

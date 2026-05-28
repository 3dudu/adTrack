import { Router } from 'express';
import * as gameService from '../services/gameService';

const router = Router();

router.get('/api/v1/games', async (_req, res, next) => {
  try {
    const data = await gameService.list();
    res.json({ code: 0, message: 'ok', data });
  } catch (err) { next(err); }
});

router.get('/api/v1/games/:id', async (req, res, next) => {
  try {
    const data = await gameService.getById(Number(req.params.id));
    if (!data) return res.status(404).json({ code: 404, message: 'Not found' });
    res.json({ code: 0, message: 'ok', data });
  } catch (err) { next(err); }
});

router.post('/api/v1/games', async (req, res, next) => {
  try {
    const data = await gameService.create(req.body);
    res.status(201).json({ code: 0, message: 'ok', data });
  } catch (err) { next(err); }
});

router.put('/api/v1/games/:id', async (req, res, next) => {
  try {
    const data = await gameService.update(Number(req.params.id), req.body);
    res.json({ code: 0, message: 'ok', data });
  } catch (err) { next(err); }
});

router.delete('/api/v1/games/:id', async (req, res, next) => {
  try {
    await gameService.remove(Number(req.params.id));
    res.json({ code: 0, message: 'ok' });
  } catch (err) { next(err); }
});

export default router;

import { Router } from 'express';
import * as ruleService from '../services/ruleService';

const router = Router();

router.get('/api/v1/games/:gameId/rules', async (req, res, next) => {
  try {
    const data = await ruleService.listByGame(Number(req.params.gameId));
    res.json({ code: 0, message: 'ok', data });
  } catch (err) { next(err); }
});

router.get('/api/v1/rules/:id', async (req, res, next) => {
  try {
    const data = await ruleService.getById(Number(req.params.id));
    if (!data) return res.status(404).json({ code: 404, message: 'Not found' });
    res.json({ code: 0, message: 'ok', data });
  } catch (err) { next(err); }
});

router.post('/api/v1/games/:gameId/rules', async (req, res, next) => {
  try {
    const data = await ruleService.create(Number(req.params.gameId), req.body);
    res.status(201).json({ code: 0, message: 'ok', data });
  } catch (err) { next(err); }
});

router.put('/api/v1/rules/:id', async (req, res, next) => {
  try {
    const data = await ruleService.update(Number(req.params.id), req.body);
    res.json({ code: 0, message: 'ok', data });
  } catch (err) { next(err); }
});

router.delete('/api/v1/rules/:id', async (req, res, next) => {
  try {
    await ruleService.remove(Number(req.params.id));
    res.json({ code: 0, message: 'ok' });
  } catch (err) { next(err); }
});

export default router;

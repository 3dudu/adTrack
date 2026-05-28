import { Router } from 'express';
import * as channelService from '../services/channelService';

const router = Router();

router.get('/api/v1/channels', async (req, res, next) => {
  try {
    const gameId = req.query.game_id ? Number(req.query.game_id) : undefined;
    const networkId = req.query.network_id ? Number(req.query.network_id) : undefined;
    const data = await channelService.list({ game_id: gameId, network_id: networkId });
    res.json({ code: 0, message: 'ok', data });
  } catch (err) { next(err); }
});

router.get('/api/v1/channels/:id', async (req, res, next) => {
  try {
    const data = await channelService.getById(Number(req.params.id));
    if (!data) return res.status(404).json({ code: 404, message: 'Not found' });
    res.json({ code: 0, message: 'ok', data });
  } catch (err) { next(err); }
});

router.post('/api/v1/channels', async (req, res, next) => {
  try {
    const data = await channelService.create(req.body);
    res.status(201).json({ code: 0, message: 'ok', data });
  } catch (err) { next(err); }
});

router.put('/api/v1/channels/:id', async (req, res, next) => {
  try {
    const data = await channelService.update(Number(req.params.id), req.body);
    res.json({ code: 0, message: 'ok', data });
  } catch (err) { next(err); }
});

router.delete('/api/v1/channels/:id', async (req, res, next) => {
  try {
    await channelService.remove(Number(req.params.id));
    res.json({ code: 0, message: 'ok' });
  } catch (err) { next(err); }
});

export default router;

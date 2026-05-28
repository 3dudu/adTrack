import { Router } from 'express';
import { ipLimiter, keyLimiter } from '../middleware/rateLimiter';
import { apiKeyAuth } from '../middleware/apiKeyAuth';
import { validate, trackEventSchema, batchTrackSchema } from '../middleware/validate';
import * as trackingService from '../services/trackingService';

const router = Router();

// All tracking routes apply API key auth + multi-level rate limiting
router.use(apiKeyAuth);
router.use(ipLimiter);
router.use(keyLimiter);

/**
 * 从请求中提取上报参数。
 * 优先级: 请求体 body > URL 查询参数 query
 * game_id / channel_id 由 apiKeyAuth 中间件从 api_key 查出并注入。
 */
function extractInput(req: any): Record<string, unknown> {
  const body = req.body || {};
  const query = req.query || {};
  return {
    ...query,           // URL query 参数（GET 请求用）
    ...body,            // body 参数（POST 请求用）
    game_id: req.game_id || body.game_id,
    channel_id: req.channel_id || body.channel_id,
  };
}

function parseQuery(req: any): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(req.query)) {
    if (key === 'api_key') continue; // 跳过鉴权参数
    result[key] = val;
  }
  return result;
}

// POST /api/v1/track/impression
router.post('/api/v1/track/impression', validate(trackEventSchema), async (req, res, next) => {
  try {
    const input = { ...req.body, game_id: (req as any).game_id, channel_id: (req as any).channel_id };
    const result = await trackingService.processEvent(input, 'impression');
    res.json({ code: 0, message: 'ok', data: result });
  } catch (err) { next(err); }
});

// GET /api/v1/track/impression — 华为等媒体用 GET 回调
router.get('/api/v1/track/impression', async (req, res, next) => {
  try {
    const input = { ...parseQuery(req), game_id: (req as any).game_id, channel_id: (req as any).channel_id };
    const result = await trackingService.processEvent(input, 'impression');
    res.json({ code: 0, message: 'ok', data: result });
  } catch (err) { next(err); }
});

// POST /api/v1/track/click
router.post('/api/v1/track/click', validate(trackEventSchema), async (req, res, next) => {
  try {
    const input = { ...req.body, game_id: (req as any).game_id, channel_id: (req as any).channel_id };
    const result = await trackingService.processEvent(input, 'click');
    res.json({ code: 0, message: 'ok', data: result });
  } catch (err) { next(err); }
});

// GET /api/v1/track/click
router.get('/api/v1/track/click', async (req, res, next) => {
  try {
    const input = { ...parseQuery(req), game_id: (req as any).game_id, channel_id: (req as any).channel_id };
    const result = await trackingService.processEvent(input, 'click');
    res.json({ code: 0, message: 'ok', data: result });
  } catch (err) { next(err); }
});

// POST /api/v1/track/batch
router.post('/api/v1/track/batch', validate(batchTrackSchema), async (req, res, next) => {
  try {
    const { events } = req.body;
    const result = await trackingService.processBatch(events, 'click');
    res.json({ code: 0, message: 'ok', data: result });
  } catch (err) { next(err); }
});

export default router;

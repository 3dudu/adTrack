import type { Request, Response, NextFunction } from 'express';
import { getPool } from '../db';

/**
 * API Key 鉴权中间件
 *
 * 支持两种传参方式:
 *   1. 请求头: X-API-Key: <api_key>
 *   2. URL 参数: ?api_key=<api_key>
 *
 * 通过 api_key 在 tracking_channels 表中查找对应的游戏和渠道，
 * 找到后将 game_id、channel_id、network_type 注入到 req 上，
 * 下游路由和 service 可直接使用。
 */
export async function apiKeyAuth(req: Request, res: Response, next: NextFunction) {
  const apiKey = (req.headers['x-api-key'] || req.query.api_key) as string | undefined;

  if (!apiKey) {
    return res.status(401).json({ code: 401, message: 'Missing api_key (header X-API-Key or query ?api_key=)' });
  }

  try {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT tc.id as channel_id, tc.game_id, an.id as network_id, an.network_type
       FROM tracking_channels tc
       JOIN ad_networks an ON tc.network_id = an.id
       WHERE tc.api_key = ? AND tc.status = 1 AND an.status = 1`,
      [apiKey]
    );

    const result = (rows as any[])[0];
    if (!result) {
      return res.status(401).json({ code: 401, message: 'Invalid api_key' });
    }

    // 注入到请求对象，下游直接使用
    (req as any).game_id = result.game_id;
    (req as any).channel_id = result.channel_id;
    (req as any).network_id = result.network_id;
    (req as any).network_type = result.network_type;

    next();
  } catch (err) {
    console.error('[apiKeyAuth] error:', err);
    return res.status(500).json({ code: 500, message: 'Auth service error' });
  }
}

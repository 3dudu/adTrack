import type { Request, Response, NextFunction } from 'express';
import { z, ZodSchema } from 'zod';

const idfaRegex = /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/i;
const gaidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const oaidRegex = /^[0-9a-f]{32}$/i;

// 媒体监测上报通用 schema：覆盖华为鲸鸿动能等媒体的监测字段
// 所有媒体无关的通用字段在顶层，媒体特有字段放在 raw_data 中透传
export const trackEventSchema = z.object({
  game_id: z.number().int().positive().optional(),   // 可通过 api_key 自动注入
  channel_id: z.number().int().positive().optional(),

  // === 设备标识（至少提供一个） ===
  device_idfa: z.string().regex(idfaRegex).optional(),
  device_gaid: z.string().regex(gaidRegex).optional(),
  device_oaid: z.string().regex(oaidRegex).optional(),

  // === 设备与网络信息 ===
  device_ip: z.string().optional(),       // 不强制 IP 格式，部分媒体传内网IP
  device_ua: z.string().max(1024).optional(),
  os_version: z.string().max(64).optional(),
  network_type: z.string().max(32).optional(),
  screen_width: z.number().optional(),
  screen_height: z.number().optional(),

  // === 华为鲸鸿动能特有字段 ===
  tracking_enabled: z.string().optional(),
  oaid_md5: z.string().optional(),
  emui_version: z.string().optional(),

  // === 广告与活动信息 ===
  click_id: z.string().max(255).optional(),          // 通用点击ID
  trace_time: z.string().max(64).optional(),          // 华为监测时间戳
  transunique_id: z.string().max(255).optional(),     // 统一跟踪ID
  campaign_id: z.string().max(255).optional(),
  adgroup_id: z.string().max(255).optional(),
  content_id: z.string().max(255).optional(),
  campaign_name: z.string().max(255).optional(),
  adgroup_name: z.string().max(255).optional(),
  content_name: z.string().max(255).optional(),
  corp_id: z.string().max(255).optional(),
  app_id: z.string().max(255).optional(),

  // === 回传与跟踪 ===
  callback: z.string().max(2048).optional(),          // 华为回调参数（不一定URL格式）
  referrer: z.string().max(2048).optional(),          // 广告跟踪标识符
  deep_link: z.string().max(2048).optional(),
  product_id: z.string().max(255).optional(),
  store_id: z.string().max(255).optional(),

  // === 媒体与发布商 ===
  channel: z.string().max(255).optional(),            // 媒体渠道流量入口
  publisher_type: z.number().optional(),
  publisher_app_id: z.string().max(255).optional(),
  log_id: z.string().max(255).optional(),
  first_industry: z.string().max(255).optional(),
  second_industry: z.string().max(255).optional(),
  exp_id: z.string().max(255).optional(),
  dpa_referee: z.string().max(255).optional(),

  // === 额外透传 ===
  raw_data: z.record(z.unknown()).optional(),
  reported_at: z.string().datetime().optional(),
}).refine(
  data => data.device_idfa || data.device_gaid || data.device_oaid,
  { message: 'At least one device identifier (idfa/gaid/oaid) is required' }
);

export const batchTrackSchema = z.object({
  events: z.array(trackEventSchema).min(1).max(500),
});

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errors = result.error.flatten();
      return res.status(422).json({
        code: 422,
        message: 'Validation failed',
        errors: errors.fieldErrors,
      });
    }
    req.body = result.data;
    next();
  };
}

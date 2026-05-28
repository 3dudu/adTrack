import { getPool } from '../db';
import type { TrackEventInput, TrackingEventType } from '@adtrack/shared';

/** 核心字段列表：这些字段有独立的数据库列 */
const CORE_FIELDS = new Set([
  'game_id', 'channel_id', 'event_type',
  'device_idfa', 'device_gaid', 'device_oaid',
  'device_ip', 'device_ua', 'click_id', 'callback', 'referrer', 'campaign_id',
  'reported_at', 'raw_data',
]);

/**
 * 将媒体监测上报的所有字段存储到数据库。
 * 核心字段存独立列，其余字段合并到 raw_data JSON 中透传。
 */
function buildRawData(input: TrackEventInput): Record<string, unknown> {
  const extra: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (!CORE_FIELDS.has(key) && value !== undefined && value !== null) {
      extra[key] = value;
    }
  }
  // 合并已有的 raw_data
  if (input.raw_data) {
    Object.assign(extra, input.raw_data);
  }
  return extra;
}

export async function processEvent(
  input: TrackEventInput,
  eventType: TrackingEventType
): Promise<{ event_id: number }> {
  const pool = getPool();
  const now = new Date().toISOString();
  const rawData = buildRawData(input);

  const [result] = await pool.execute(
    `INSERT INTO ad_tracking_events
     (game_id, channel_id, event_type, device_idfa, device_gaid, device_oaid,
      device_ip, device_ua, click_id, callback, referrer, campaign_id,
      raw_data, reported_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.game_id,
      input.channel_id || null,
      eventType,
      input.device_idfa || null,
      input.device_gaid || null,
      input.device_oaid || null,
      input.device_ip || null,
      input.device_ua || null,
      input.click_id || null,
      input.callback || null,
      input.referrer || null,
      input.campaign_id || null,
      Object.keys(rawData).length > 0 ? JSON.stringify(rawData) : null,
      input.reported_at || now,
      now,
    ]
  );

  return { event_id: (result as any).insertId };
}

export async function processBatch(
  events: TrackEventInput[],
  eventType: TrackingEventType
): Promise<{ accepted_count: number }> {
  const pool = getPool();
  const now = new Date().toISOString();

  const rows = events.map(e => {
    const rawData = buildRawData(e);
    return [
      e.game_id,
      e.channel_id || null,
      eventType,
      e.device_idfa || null,
      e.device_gaid || null,
      e.device_oaid || null,
      e.device_ip || null,
      e.device_ua || null,
      e.click_id || null,
      e.callback || null,
      e.referrer || null,
      e.campaign_id || null,
      Object.keys(rawData).length > 0 ? JSON.stringify(rawData) : null,
      e.reported_at || now,
      now,
    ];
  });

  const placeholders = rows.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
  const flatValues = rows.flat();

  const [result] = await pool.execute(
    `INSERT INTO ad_tracking_events
     (game_id, channel_id, event_type, device_idfa, device_gaid, device_oaid,
      device_ip, device_ua, click_id, callback, referrer, campaign_id,
      raw_data, reported_at, created_at)
     VALUES ${placeholders}`,
    flatValues
  );

  return { accepted_count: (result as any).affectedRows || 0 };
}

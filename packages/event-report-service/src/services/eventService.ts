import { getPool } from '../db';
import { enqueueMatchJob } from '../queue';
import type { ReportEventInput } from '@adtrack/shared';

export async function processEvent(input: ReportEventInput): Promise<{ event_id: number }> {
  const pool = getPool();
  const now = new Date().toISOString();

  // 1. Insert into game_events
  const [result] = await pool.execute(
    `INSERT INTO game_events
     (game_id, event_name, device_idfa, device_gaid, device_oaid,
      device_ip, user_id, event_value, raw_data, occurred_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.game_id,
      input.event_name,
      input.device_idfa || null,
      input.device_gaid || null,
      input.device_oaid || null,
      input.device_ip || null,
      input.user_id || null,
      input.event_value || null,
      input.raw_data ? JSON.stringify(input.raw_data) : null,
      input.occurred_at,
      now,
    ]
  );

  const eventId = (result as any).insertId;

  // 2. Enqueue attribution match job (fire-and-forget)
  await enqueueMatchJob(eventId, input.game_id);

  return { event_id: eventId };
}

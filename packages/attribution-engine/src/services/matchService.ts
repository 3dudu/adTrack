import type { GameEvent, AttributionRule } from '@adtrack/shared';
import { getPool } from '../db';
import { algorithmRegistry } from '../registry';
import { enqueueCallbackJob } from '../queue';

export async function processGameEvent(
  gameEvent: GameEvent,
  gameId: number
): Promise<void> {
  const db = getPool();

  // Fetch active rules for this game, ordered by priority
  const [rules] = await db.execute(
    `SELECT * FROM attribution_rules
     WHERE game_id = ? AND status = 1
     ORDER BY priority DESC`,
    [gameId]
  );

  const ruleRows = rules as any[];

  for (const ruleRow of ruleRows) {
    const triggerEvents = JSON.parse(ruleRow.trigger_events);
    if (!triggerEvents.includes(gameEvent.event_name)) {
      continue;
    }

    const algorithm = algorithmRegistry.get(ruleRow.algorithm);
    if (!algorithm) {
      console.warn(`[matchService] algorithm "${ruleRow.algorithm}" not found, skipping rule ${ruleRow.id}`);
      continue;
    }

    const rule: AttributionRule = {
      id: ruleRow.id,
      game_id: ruleRow.game_id,
      rule_name: ruleRow.rule_name,
      algorithm: ruleRow.algorithm,
      algorithm_config: ruleRow.algorithm_config ? JSON.parse(ruleRow.algorithm_config) : null,
      trigger_events: triggerEvents,
      priority: ruleRow.priority,
      status: ruleRow.status,
      created_at: ruleRow.created_at,
      updated_at: ruleRow.updated_at,
    };

    const result = await algorithm.execute({
      gameEvent,
      gameId,
      rule,
      db,
    });

    if (result && result.matched) {
      const accumulationSnapshot = result.metadata?.accumulation_snapshot
        ? JSON.stringify(result.metadata.accumulation_snapshot)
        : null;

      const matchType = result.match_type!;
      const matchField = result.match_field!;
      const trackingEventId = result.tracking_event_id!;

      const [insertResult] = await db.execute(
        `INSERT INTO attribution_results
         (game_id, channel_id, rule_id, match_type, match_field,
          tracking_event_id, trigger_event_id, accumulation_snapshot,
          callback_status, callback_url, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, NOW())`,
        [
          gameId,
          result.channel_id || null,
          rule.id,
          matchType,
          matchField,
          trackingEventId,
          gameEvent.id,
          accumulationSnapshot,
          null,
        ]
      );

      const resultId = (insertResult as any).insertId;

      // Fetch tracking event details for callback
      const [trackingRows] = await db.query(
        `SELECT callback, device_idfa, device_gaid, device_oaid, device_ip, device_ua,
                referrer, campaign_id, raw_data
         FROM ad_tracking_events WHERE id = ?`,
        [trackingEventId]
      );
      const trackingEvent = (trackingRows as any[])[0];

      // Build callback context — pass all tracking raw_data for SRN protocol
      const callbackExtra = result.channel_id ? {
        channel_id: result.channel_id,
        oaid: trackingEvent?.device_oaid || gameEvent.device_oaid,
        gaid: trackingEvent?.device_gaid || gameEvent.device_gaid,
        device_ip: trackingEvent?.device_ip || gameEvent.device_ip,
        user_agent: trackingEvent?.device_ua,
        event_name: gameEvent.event_name,
        event_time: gameEvent.occurred_at?.toISOString?.() || new Date().toISOString(),
        event_value: gameEvent.event_value,
        referrer: trackingEvent?.referrer,
        app_package_name: trackingEvent?.campaign_id,
        raw_data: trackingEvent?.raw_data,
      } : undefined;

      if (trackingEvent?.callback || callbackExtra) {
        await db.execute(
          `UPDATE attribution_results SET callback_url = ? WHERE id = ?`,
          [trackingEvent?.callback || 'srn', resultId]
        );
        await enqueueCallbackJob(resultId, trackingEvent?.callback || '', callbackExtra);
      }

      await updateAccumulatorDedup(db, gameEvent, gameId, rule.id);

      // First-match-wins
      break;
    }
  }
}

async function updateAccumulatorDedup(
  db: any,
  gameEvent: GameEvent,
  gameId: number,
  ruleId: number
): Promise<void> {
  const deviceIdfa = gameEvent.device_idfa || '';
  const deviceGaid = gameEvent.device_gaid || '';
  const deviceOaid = gameEvent.device_oaid || '';

  try {
    await db.execute(
      `INSERT INTO attribution_accumulators
       (game_id, rule_id, device_idfa, device_gaid, device_oaid, event_name,
        event_count, event_sum, window_start, window_end, threshold_met, attributed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'dedup', 0, 0, NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY), 1, 1, NOW(), NOW())
       ON DUPLICATE KEY UPDATE attributed = 1, threshold_met = 1, updated_at = NOW()`,
      [gameId, ruleId, deviceIdfa, deviceGaid, deviceOaid]
    );
  } catch (err) {
    console.warn('[matchService] dedup update failed:', err);
  }
}

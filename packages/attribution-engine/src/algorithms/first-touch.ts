import type {
  AlgorithmExecuteParams,
  AlgorithmMatchResult,
  AttributionAlgorithm,
  AlgorithmInfo,
} from './interface';

const algorithmInfo: AlgorithmInfo = {
  name: 'first-touch',
  description: 'First-touch attribution: match the earliest click or impression within the lookback window',
  configSchema: {
    type: 'object',
    properties: {
      match_fields: {
        type: 'array',
        items: { type: 'string', enum: ['device_idfa', 'device_gaid', 'device_oaid'] },
        description: 'Device identifier fields to use for matching',
      },
      click_lookback_window: {
        type: 'number',
        description: 'Click lookback window in seconds (default: 30 days)',
      },
      impression_lookback_window: {
        type: 'number',
        description: 'Impression lookback window in seconds (default: 1 day)',
      },
    },
    required: ['match_fields'],
  },
};

interface FirstTouchConfig {
  match_fields: string[];
  click_lookback_window?: number;
  impression_lookback_window?: number;
}

export class FirstTouchAlgorithm implements AttributionAlgorithm {
  readonly info = algorithmInfo;

  validateConfig(config: unknown): boolean {
    const cfg = config as FirstTouchConfig;
    if (!cfg || !Array.isArray(cfg.match_fields) || cfg.match_fields.length === 0) {
      return false;
    }
    return true;
  }

  async execute(params: AlgorithmExecuteParams): Promise<AlgorithmMatchResult | null> {
    const { gameEvent, rule, db } = params;
    const config = rule.algorithm_config as FirstTouchConfig;

    const clickWindow = config.click_lookback_window || 2592000;
    const impressionWindow = config.impression_lookback_window || 86400;

    // Build device condition list from the game event
    const deviceConditions: Array<{ field: string; value: string }> = [];
    for (const field of config.match_fields) {
      const value = (gameEvent as any)[field];
      if (value) {
        deviceConditions.push({ field, value });
      }
    }

    if (deviceConditions.length === 0) return null;

    // Try click match first (earliest click wins)
    for (const { field, value } of deviceConditions) {
      const [rows] = await db.execute(
        `SELECT id, channel_id FROM ad_tracking_events
         WHERE game_id = ? AND event_type = 'click' AND ${field} = ?
           AND reported_at >= DATE_SUB(NOW(), INTERVAL ? SECOND)
         ORDER BY reported_at ASC LIMIT 1`,
        [params.gameId, value, clickWindow]
      );
      const clickRows = rows as any[];
      if (clickRows.length > 0) {
        return {
          matched: true,
          match_type: 'click',
          match_field: field,
          tracking_event_id: clickRows[0].id,
          channel_id: clickRows[0].channel_id,
        };
      }
    }

    // Try impression match
    for (const { field, value } of deviceConditions) {
      const [rows] = await db.execute(
        `SELECT id, channel_id FROM ad_tracking_events
         WHERE game_id = ? AND event_type = 'impression' AND ${field} = ?
           AND reported_at >= DATE_SUB(NOW(), INTERVAL ? SECOND)
         ORDER BY reported_at ASC LIMIT 1`,
        [params.gameId, value, impressionWindow]
      );
      const impressionRows = rows as any[];
      if (impressionRows.length > 0) {
        return {
          matched: true,
          match_type: 'impression',
          match_field: field,
          tracking_event_id: impressionRows[0].id,
          channel_id: impressionRows[0].channel_id,
        };
      }
    }

    return null;
  }
}

import type {
  AlgorithmExecuteParams,
  AlgorithmMatchResult,
  AttributionAlgorithm,
  AlgorithmInfo,
} from './interface';

const algorithmInfo: AlgorithmInfo = {
  name: 'event-accumulator',
  description: 'Accumulated attribution: trigger attribution when game events reach configured thresholds',
  configSchema: {
    type: 'object',
    properties: {
      match_fields: {
        type: 'array',
        items: { type: 'string', enum: ['device_idfa', 'device_gaid', 'device_oaid'] },
      },
      click_lookback_window: { type: 'number' },
      impression_lookback_window: { type: 'number' },
      accumulation: {
        type: 'object',
        properties: {
          time_window: { type: 'number' },
          logic: { type: 'string', enum: ['all', 'any'] },
          counters: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                event_name: { type: 'string' },
                type: { type: 'string', enum: ['count', 'sum'] },
                operator: { type: 'string', enum: ['gte', 'gt', 'eq', 'lte', 'lt'] },
                threshold: { type: 'number' },
              },
              required: ['event_name', 'type', 'operator', 'threshold'],
            },
          },
        },
        required: ['time_window', 'logic', 'counters'],
      },
    },
    required: ['match_fields', 'accumulation'],
  },
};

interface AccumulationConfig {
  time_window: number;
  logic: 'all' | 'any';
  counters: Array<{
    event_name: string;
    type: 'count' | 'sum';
    field?: string;
    operator: 'gte' | 'gt' | 'eq' | 'lte' | 'lt';
    threshold: number;
  }>;
}

interface EventAccumulatorConfig {
  match_fields: string[];
  click_lookback_window?: number;
  impression_lookback_window?: number;
  accumulation: AccumulationConfig;
}

export class EventAccumulatorAlgorithm implements AttributionAlgorithm {
  readonly info = algorithmInfo;

  validateConfig(config: unknown): boolean {
    const cfg = config as EventAccumulatorConfig;
    if (!cfg || !cfg.accumulation || !Array.isArray(cfg.accumulation.counters) || cfg.accumulation.counters.length === 0) {
      return false;
    }
    return true;
  }

  async execute(params: AlgorithmExecuteParams): Promise<AlgorithmMatchResult | null> {
    const { gameEvent, gameId, rule, db } = params;
    const config = rule.algorithm_config as EventAccumulatorConfig;

    // 1. Extract device IDs from the game event
    const deviceConditions: Array<{ field: string; value: string }> = [];
    for (const field of config.match_fields) {
      const value = (gameEvent as any)[field];
      if (value) {
        deviceConditions.push({ field, value });
      }
    }

    if (deviceConditions.length === 0) return null;

    // 2. Build the accumulation WHERE clause
    const eventNames = config.accumulation.counters.map(c => c.event_name);
    const whereClauses = deviceConditions.map(c => `${c.field} = ?`);
    const whereParams = deviceConditions.map(c => c.value);

    // 3. Query accumulated event data
    const [rows] = await db.execute(
      `SELECT event_name, COUNT(*) as cnt, COALESCE(SUM(event_value), 0) as total
       FROM game_events
       WHERE game_id = ?
         AND (${whereClauses.join(' OR ')})
         AND occurred_at >= DATE_SUB(NOW(), INTERVAL ? SECOND)
         AND event_name IN (${eventNames.map(() => '?').join(',')})
       GROUP BY event_name`,
      [gameId, ...whereParams, config.accumulation.time_window, ...eventNames]
    );

    const aggRows = rows as Array<{ event_name: string; cnt: number; total: number }>;

    // Build aggregation map
    const aggMap = new Map<string, { count: number; sum: number }>();
    for (const row of aggRows) {
      aggMap.set(row.event_name, { count: row.cnt, sum: row.total });
    }

    // 4. Check counters
    const results = config.accumulation.counters.map(counter => {
      const agg = aggMap.get(counter.event_name) || { count: 0, sum: 0 };
      const value = counter.type === 'count' ? agg.count : agg.sum;
      const passed = this.compare(value, counter.operator, counter.threshold);
      return { counter, value, passed };
    });

    const allPassed = results.every(r => r.passed);
    const anyPassed = results.some(r => r.passed);

    const triggered = config.accumulation.logic === 'all' ? allPassed : anyPassed;
    if (!triggered) return null;

    // 5. Check dedup: already attributed for this rule+device+window?
    const dedupParams: string[] = [];
    const dedupClauses: string[] = [];
    for (const { field, value } of deviceConditions) {
      dedupClauses.push(`${field} = ?`);
      dedupParams.push(value);
    }

    const [dupRows] = await db.execute(
      `SELECT id FROM attribution_accumulators
       WHERE game_id = ? AND rule_id = ?
         AND (${dedupClauses.join(' OR ')})
         AND attributed = 1
         AND window_end >= NOW()
       LIMIT 1`,
      [gameId, rule.id, ...dedupParams]
    );

    if ((dupRows as any[]).length > 0) return null;

    // 6. Try to match against ad_tracking_events (same as first-touch)
    const clickWindow = config.click_lookback_window || 2592000;
    const impressionWindow = config.impression_lookback_window || 86400;

    for (const { field, value } of deviceConditions) {
      const [clickRows] = await db.execute(
        `SELECT id, channel_id FROM ad_tracking_events
         WHERE game_id = ? AND event_type = 'click' AND ${field} = ?
           AND reported_at >= DATE_SUB(NOW(), INTERVAL ? SECOND)
         ORDER BY reported_at ASC LIMIT 1`,
        [gameId, value, clickWindow]
      );

      const clicks = clickRows as any[];
      if (clicks.length > 0) {
        return {
          matched: true,
          match_type: 'click',
          match_field: field,
          tracking_event_id: clicks[0].id,
          channel_id: clicks[0].channel_id,
          metadata: {
            accumulation_snapshot: Object.fromEntries(aggMap),
          },
        };
      }
    }

    for (const { field, value } of deviceConditions) {
      const [impRows] = await db.execute(
        `SELECT id, channel_id FROM ad_tracking_events
         WHERE game_id = ? AND event_type = 'impression' AND ${field} = ?
           AND reported_at >= DATE_SUB(NOW(), INTERVAL ? SECOND)
         ORDER BY reported_at ASC LIMIT 1`,
        [gameId, value, impressionWindow]
      );

      const impressions = impRows as any[];
      if (impressions.length > 0) {
        return {
          matched: true,
          match_type: 'impression',
          match_field: field,
          tracking_event_id: impressions[0].id,
          channel_id: impressions[0].channel_id,
          metadata: {
            accumulation_snapshot: Object.fromEntries(aggMap),
          },
        };
      }
    }

    return null;
  }

  private compare(value: number, operator: string, threshold: number): boolean {
    switch (operator) {
      case 'gte': return value >= threshold;
      case 'gt':  return value > threshold;
      case 'eq':  return value === threshold;
      case 'lte': return value <= threshold;
      case 'lt':  return value < threshold;
      default:    return false;
    }
  }
}

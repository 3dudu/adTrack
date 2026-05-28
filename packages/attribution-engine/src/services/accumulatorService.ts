import { getPool } from '../db';

/**
 * Read accumulated event counts for a device across all matching device fields.
 * This is called by algorithms that need aggregation data.
 */
export async function getAccumulatedCounts(
  gameId: number,
  deviceConditions: Array<{ field: string; value: string }>,
  eventNames: string[],
  timeWindowSeconds: number
): Promise<Map<string, { count: number; sum: number }>> {
  const db = getPool();

  if (deviceConditions.length === 0) return new Map();

  const whereClauses = deviceConditions.map(c => `${c.field} = ?`);
  const whereParams = deviceConditions.map(c => c.value);

  const placeholders = eventNames.map(() => '?');

  const [rows] = await db.execute(
    `SELECT event_name, COUNT(*) as cnt, COALESCE(SUM(event_value), 0) as total
     FROM game_events
     WHERE game_id = ?
       AND (${whereClauses.join(' OR ')})
       AND occurred_at >= DATE_SUB(NOW(), INTERVAL ? SECOND)
       AND event_name IN (${placeholders.join(',')})
     GROUP BY event_name`,
    [gameId, ...whereParams, timeWindowSeconds, ...eventNames]
  );

  const aggRows = rows as Array<{ event_name: string; cnt: number; total: number }>;
  const result = new Map<string, { count: number; sum: number }>();

  for (const row of aggRows) {
    result.set(row.event_name, { count: row.cnt, sum: row.total });
  }

  // Fill in zeros for event_names that have no hits
  for (const name of eventNames) {
    if (!result.has(name)) {
      result.set(name, { count: 0, sum: 0 });
    }
  }

  return result;
}

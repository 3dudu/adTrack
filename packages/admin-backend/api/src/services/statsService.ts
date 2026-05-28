import { getPool } from '../db';

export async function attributionStats(filters: { game_id?: number; start_date?: string; end_date?: string }) {
  const pool = getPool();
  let whereSql = 'WHERE 1=1';
  const values: any[] = [];

  if (filters.game_id) {
    whereSql += ' AND game_id = ?';
    values.push(filters.game_id);
  }
  if (filters.start_date) {
    whereSql += ' AND created_at >= ?';
    values.push(filters.start_date);
  }
  if (filters.end_date) {
    whereSql += ' AND created_at <= ?';
    values.push(filters.end_date);
  }

  // Total attributions
  const [totalRows] = await pool.execute(
    `SELECT COUNT(*) as total FROM attribution_results ${whereSql}`,
    values
  );
  const total = (totalRows as any[])[0].total;

  // By channel
  const [byChannel] = await pool.execute(
    `SELECT channel_id, COUNT(*) as count FROM attribution_results ${whereSql} GROUP BY channel_id ORDER BY count DESC`,
    values
  );

  // By match type
  const [byMatchType] = await pool.execute(
    `SELECT match_type, COUNT(*) as count FROM attribution_results ${whereSql} GROUP BY match_type`,
    values
  );

  // Daily trend (last 30 days)
  const [dailyTrend] = await pool.execute(
    `SELECT DATE(created_at) as date, COUNT(*) as count
     FROM attribution_results
     WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
     GROUP BY DATE(created_at)
     ORDER BY date`,
    values.slice(0, values.length)
  );

  return { total, by_channel: byChannel, by_match_type: byMatchType, daily_trend: dailyTrend };
}

export async function eventStats(filters: { game_id?: number; start_date?: string; end_date?: string }) {
  const pool = getPool();
  let whereSql = 'WHERE 1=1';
  const values: any[] = [];

  if (filters.game_id) {
    whereSql += ' AND game_id = ?';
    values.push(filters.game_id);
  }
  if (filters.start_date) {
    whereSql += ' AND occurred_at >= ?';
    values.push(filters.start_date);
  }
  if (filters.end_date) {
    whereSql += ' AND occurred_at <= ?';
    values.push(filters.end_date);
  }

  // Total
  const [totalRows] = await pool.execute(
    `SELECT COUNT(*) as total FROM game_events ${whereSql}`,
    values
  );
  const total = (totalRows as any[])[0].total;

  // By event name
  const [byEventName] = await pool.execute(
    `SELECT event_name, COUNT(*) as count FROM game_events ${whereSql} GROUP BY event_name ORDER BY count DESC`,
    values
  );

  // Daily trend
  const [dailyTrend] = await pool.execute(
    `SELECT DATE(occurred_at) as date, COUNT(*) as count
     FROM game_events
     WHERE occurred_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
     GROUP BY DATE(occurred_at)
     ORDER BY date`,
    []
  );

  return { total, by_event_name: byEventName, daily_trend: dailyTrend };
}

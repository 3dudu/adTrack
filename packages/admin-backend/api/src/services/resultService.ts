import { getPool } from '../db';
import { PAGINATION } from '@adtrack/shared';

export async function query(filters: {
  game_id?: number;
  channel_id?: number;
  callback_status?: string;
  page?: number;
  page_size?: number;
}) {
  const pool = getPool();
  const page = Math.max(1, filters.page || PAGINATION.DEFAULT_PAGE);
  const pageSize = Math.min(PAGINATION.MAX_PAGE_SIZE, filters.page_size || PAGINATION.DEFAULT_PAGE_SIZE);
  const offset = (page - 1) * pageSize;

  // Build WHERE clause and params
  const conditions: string[] = [];
  const params: any[] = [];

  if (filters.game_id) {
    conditions.push('ar.game_id = ?');
    params.push(filters.game_id);
  }
  if (filters.channel_id) {
    conditions.push('ar.channel_id = ?');
    params.push(filters.channel_id);
  }
  if (filters.callback_status) {
    conditions.push('ar.callback_status = ?');
    params.push(filters.callback_status);
  }

  const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

  // Count
  const [countRows] = await pool.query(
    `SELECT COUNT(*) as total FROM attribution_results ar ${whereClause}`,
    params
  );
  const total = (countRows as any[])[0].total;

  // Data — use query() instead of execute() to avoid prepared-statement param issues
  const [rows] = await pool.query(
    `SELECT ar.*, g.app_name as game_name, an.network_name as channel_name
     FROM attribution_results ar
     LEFT JOIN games g ON ar.game_id = g.id
     LEFT JOIN tracking_channels tc ON ar.channel_id = tc.id
     LEFT JOIN ad_networks an ON tc.network_id = an.id
     ${whereClause}
     ORDER BY ar.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  return { items: rows, total, page, page_size: pageSize };
}

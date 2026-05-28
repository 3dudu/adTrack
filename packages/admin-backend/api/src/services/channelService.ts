import { getPool } from '../db';
import type { CreateChannelInput, UpdateChannelInput } from '@adtrack/shared';
import crypto from 'crypto';

function generateApiKey(): string {
  return 'adt_' + crypto.randomUUID().replace(/-/g, '');
}

export async function list(filters: { game_id?: number; network_id?: number }) {
  const pool = getPool();
  let sql = `SELECT tc.*, g.app_name as game_name, an.network_name
             FROM tracking_channels tc
             LEFT JOIN games g ON tc.game_id = g.id
             LEFT JOIN ad_networks an ON tc.network_id = an.id
             WHERE 1=1`;
  const values: any[] = [];

  if (filters.game_id) {
    sql += ' AND tc.game_id = ?';
    values.push(filters.game_id);
  }
  if (filters.network_id) {
    sql += ' AND tc.network_id = ?';
    values.push(filters.network_id);
  }

  sql += ' ORDER BY tc.created_at DESC';
  const [rows] = await pool.execute(sql, values as any[]);
  return rows;
}

export async function getById(id: number) {
  const pool = getPool();
  const [rows] = await pool.execute(
    `SELECT tc.*, g.app_name as game_name, an.network_name
     FROM tracking_channels tc
     LEFT JOIN games g ON tc.game_id = g.id
     LEFT JOIN ad_networks an ON tc.network_id = an.id
     WHERE tc.id = ?`,
    [id]
  );
  return (rows as any[])[0] || null;
}

/** 按 api_key 查找渠道（供鉴权中间件使用） */
export async function getByApiKey(apiKey: string) {
  const pool = getPool();
  const [rows] = await pool.execute(
    `SELECT tc.*, an.network_type, an.config as network_config
     FROM tracking_channels tc
     JOIN ad_networks an ON tc.network_id = an.id
     WHERE tc.api_key = ? AND tc.status = 1`,
    [apiKey]
  );
  return (rows as any[])[0] || null;
}

export async function create(input: CreateChannelInput) {
  const pool = getPool();
  const apiKey = input.api_key || generateApiKey();
  const [result] = await pool.execute(
    `INSERT INTO tracking_channels
     (game_id, network_id, channel_name, api_key, callback_url, campaign_id, tracking_params)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      input.game_id,
      input.network_id,
      input.channel_name,
      apiKey,
      input.callback_url || null,
      input.campaign_id || null,
      input.tracking_params ? JSON.stringify(input.tracking_params) : null,
    ]
  );
  return { id: (result as any).insertId, api_key: apiKey };
}

export async function update(id: number, input: UpdateChannelInput) {
  const pool = getPool();
  const fields: string[] = [];
  const values: any[] = [];

  if (input.channel_name !== undefined) { fields.push('channel_name = ?'); values.push(input.channel_name); }
  if (input.api_key !== undefined) { fields.push('api_key = ?'); values.push(input.api_key); }
  if (input.callback_url !== undefined) { fields.push('callback_url = ?'); values.push(input.callback_url); }
  if (input.campaign_id !== undefined) { fields.push('campaign_id = ?'); values.push(input.campaign_id); }
  if (input.tracking_params !== undefined) { fields.push('tracking_params = ?'); values.push(JSON.stringify(input.tracking_params)); }
  if (input.status !== undefined) { fields.push('status = ?'); values.push(input.status); }

  if (fields.length === 0) return { id };
  values.push(id);
  await pool.execute(`UPDATE tracking_channels SET ${fields.join(', ')} WHERE id = ?`, values);
  return { id };
}

export async function remove(id: number) {
  const pool = getPool();
  await pool.execute('DELETE FROM tracking_channels WHERE id = ?', [id]);
  return { id };
}

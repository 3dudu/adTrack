import { getPool } from '../db';
import type { CreateGameInput, UpdateGameInput } from '@adtrack/shared';

export async function list() {
  const pool = getPool();
  const [rows] = await pool.query('SELECT * FROM games ORDER BY created_at DESC');
  return rows;
}

export async function getById(id: number) {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM games WHERE id = ?', [id]);
  return (rows as any[])[0] || null;
}

export async function create(input: CreateGameInput) {
  const pool = getPool();
  const [result] = await pool.execute(
    'INSERT INTO games (app_name, app_package_name, app_store_id, platform) VALUES (?, ?, ?, ?)',
    [input.app_name, input.app_package_name || null, input.app_store_id || null, input.platform || 'all']
  );
  return { id: (result as any).insertId };
}

export async function update(id: number, input: UpdateGameInput) {
  const pool = getPool();
  const fields: string[] = [];
  const values: any[] = [];

  if (input.app_name !== undefined) { fields.push('app_name = ?'); values.push(input.app_name); }
  if (input.app_package_name !== undefined) { fields.push('app_package_name = ?'); values.push(input.app_package_name); }
  if (input.app_store_id !== undefined) { fields.push('app_store_id = ?'); values.push(input.app_store_id); }
  if (input.platform !== undefined) { fields.push('platform = ?'); values.push(input.platform); }
  if (input.status !== undefined) { fields.push('status = ?'); values.push(input.status); }

  if (fields.length === 0) return { id };

  values.push(id);
  await pool.execute(
    `UPDATE games SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
  return { id };
}

export async function remove(id: number) {
  const pool = getPool();
  await pool.execute('DELETE FROM games WHERE id = ?', [id]);
  return { id };
}

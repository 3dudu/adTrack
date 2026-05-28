import { getPool } from '../db';
import type { CreateNetworkInput, UpdateNetworkInput } from '@adtrack/shared';

export async function list() {
  const pool = getPool();
  const [rows] = await pool.query('SELECT * FROM ad_networks ORDER BY created_at DESC');
  return rows;
}

export async function getById(id: number) {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM ad_networks WHERE id = ?', [id]);
  return (rows as any[])[0] || null;
}

export async function create(input: CreateNetworkInput) {
  const pool = getPool();
  const [result] = await pool.execute(
    'INSERT INTO ad_networks (network_name, network_type, config) VALUES (?, ?, ?)',
    [input.network_name, input.network_type, input.config ? JSON.stringify(input.config) : null]
  );
  return { id: (result as any).insertId };
}

export async function update(id: number, input: UpdateNetworkInput) {
  const pool = getPool();
  const fields: string[] = [];
  const values: any[] = [];

  if (input.network_name !== undefined) { fields.push('network_name = ?'); values.push(input.network_name); }
  if (input.network_type !== undefined) { fields.push('network_type = ?'); values.push(input.network_type); }
  if (input.config !== undefined) { fields.push('config = ?'); values.push(JSON.stringify(input.config)); }
  if (input.status !== undefined) { fields.push('status = ?'); values.push(input.status); }

  if (fields.length === 0) return { id };
  values.push(id);
  await pool.execute(`UPDATE ad_networks SET ${fields.join(', ')} WHERE id = ?`, values as any[]);
  return { id };
}

export async function remove(id: number) {
  const pool = getPool();
  await pool.execute('DELETE FROM ad_networks WHERE id = ?', [id]);
  return { id };
}

import { getPool } from '../db';
import type { CreateRuleInput, UpdateRuleInput } from '@adtrack/shared';

export async function listByGame(gameId: number) {
  const pool = getPool();
  const [rows] = await pool.execute(
    'SELECT * FROM attribution_rules WHERE game_id = ? ORDER BY priority DESC',
    [gameId]
  );
  return rows;
}

export async function getById(id: number) {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM attribution_rules WHERE id = ?', [id]);
  return (rows as any[])[0] || null;
}

export async function create(gameId: number, input: CreateRuleInput) {
  const pool = getPool();
  const [result] = await pool.execute(
    `INSERT INTO attribution_rules
     (game_id, rule_name, algorithm, algorithm_config, trigger_events, priority)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      gameId,
      input.rule_name,
      input.algorithm,
      input.algorithm_config ? JSON.stringify(input.algorithm_config) : null,
      JSON.stringify(input.trigger_events),
      input.priority || 0,
    ]
  );
  return { id: (result as any).insertId };
}

export async function update(id: number, input: UpdateRuleInput) {
  const pool = getPool();
  const fields: string[] = [];
  const values: any[] = [];

  if (input.rule_name !== undefined) { fields.push('rule_name = ?'); values.push(input.rule_name); }
  if (input.algorithm !== undefined) { fields.push('algorithm = ?'); values.push(input.algorithm); }
  if (input.algorithm_config !== undefined) { fields.push('algorithm_config = ?'); values.push(JSON.stringify(input.algorithm_config)); }
  if (input.trigger_events !== undefined) { fields.push('trigger_events = ?'); values.push(JSON.stringify(input.trigger_events)); }
  if (input.priority !== undefined) { fields.push('priority = ?'); values.push(input.priority); }
  if (input.status !== undefined) { fields.push('status = ?'); values.push(input.status); }

  if (fields.length === 0) return { id };
  values.push(id);
  await pool.execute(`UPDATE attribution_rules SET ${fields.join(', ')} WHERE id = ?`, values as any[]);
  return { id };
}

export async function remove(id: number) {
  const pool = getPool();
  await pool.execute('DELETE FROM attribution_rules WHERE id = ?', [id]);
  return { id };
}

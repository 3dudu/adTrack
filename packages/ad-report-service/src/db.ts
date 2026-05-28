import mysql from 'mysql2/promise';
import { loadConfig } from '@adtrack/shared';

let pool: mysql.Pool | null = null;

export function getPool(): mysql.Pool {
  if (!pool) {
    const cfg = loadConfig();
    pool = mysql.createPool({
      host: cfg.mysql.host,
      port: cfg.mysql.port,
      database: cfg.mysql.database,
      user: cfg.mysql.user,
      password: cfg.mysql.password,
      charset: 'utf8mb4',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
  }
  return pool;
}

export async function getConnection(): Promise<mysql.PoolConnection> {
  return getPool().getConnection();
}

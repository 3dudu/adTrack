import type { Knex } from 'knex';
import fs from 'fs';
import path from 'path';

function loadDbConfig() {
  // Env vars take precedence
  if (process.env.MYSQL_HOST) {
    return {
      host: process.env.MYSQL_HOST,
      port: Number(process.env.MYSQL_PORT) || 3306,
      database: process.env.MYSQL_DATABASE || 'adtrack',
      user: process.env.MYSQL_USER || 'adtrack',
      password: process.env.MYSQL_PASSWORD || 'adtrack123',
    };
  }
  // Try loading from config/local.json
  const searchPaths = [
    path.resolve(process.cwd(), 'config/local.json'),
    path.resolve(process.cwd(), '../../config/local.json'),
  ];
  for (const p of searchPaths) {
    try {
      if (fs.existsSync(p)) {
        const cfg = JSON.parse(fs.readFileSync(p, 'utf-8'));
        if (cfg.mysql) return cfg.mysql;
      }
    } catch { /* ignore */ }
  }
  // Try config/default.json
  for (const p of searchPaths.map(p => p.replace('local.json', 'default.json'))) {
    try {
      if (fs.existsSync(p)) {
        const cfg = JSON.parse(fs.readFileSync(p, 'utf-8'));
        if (cfg.mysql) return cfg.mysql;
      }
    } catch { /* ignore */ }
  }
  return { host: 'localhost', port: 3306, database: 'adtrack', user: 'adtrack', password: 'adtrack123' };
}

const db = loadDbConfig();

const config: Knex.Config = {
  client: 'mysql2',
  connection: {
    host: db.host,
    port: db.port,
    database: db.database,
    user: db.user,
    password: db.password,
    charset: 'utf8mb4',
  },
  migrations: {
    directory: './migrations',
    extension: 'ts',
  },
};

export default config;

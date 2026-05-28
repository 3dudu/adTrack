import fs from 'fs';
import path from 'path';

export interface AppConfig {
  mysql: {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
  };
  redis: {
    host: string;
    port: number;
  };
  admin: {
    username: string;
    password: string;
    jwtSecret: string;
  };
  report: {
    adReportPort: number;
    eventReportPort: number;
    adReportApiKey: string;
    eventReportApiKey: string;
  };
  adminApiPort: number;
  ipFilter: {
    blacklist: string[];
    whitelist: string[];
  };
}

function findConfigPath(): string {
  // Try explicit env var first
  if (process.env.ADTRACK_CONFIG) return process.env.ADTRACK_CONFIG;

  // Try common locations relative to cwd
  const candidates = [
    path.resolve(process.cwd(), 'config'),
    path.resolve(process.cwd(), '../../config'),    // when cwd is packages/xxx
    path.resolve(__dirname, '../../../config'),      // when __dirname is dist/
  ];

  for (const p of candidates) {
    if (fs.existsSync(path.join(p, 'default.json'))) return p;
  }

  // Fallback
  return candidates[0];
}

const CONFIG_PATH = findConfigPath();

function loadJson(filePath: string): Record<string, unknown> {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
  } catch { /* ignore */ }
  return {};
}

function deepMerge(target: any, source: any): any {
  const result = { ...target };
  for (const key of Object.keys(source)) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      result[key] = deepMerge(target[key] || {}, source[key]);
    } else {
      result[key] = source[key];
    }
  }
  return result;
}

let cachedConfig: AppConfig | null = null;

function envOverride(prefix: string, config: any): void {
  // Override MySQL config from env vars
  if (process.env.MYSQL_HOST) config.mysql.host = process.env.MYSQL_HOST;
  if (process.env.MYSQL_PORT) config.mysql.port = parseInt(process.env.MYSQL_PORT, 10);
  if (process.env.MYSQL_DATABASE) config.mysql.database = process.env.MYSQL_DATABASE;
  if (process.env.MYSQL_USER) config.mysql.user = process.env.MYSQL_USER;
  if (process.env.MYSQL_PASSWORD) config.mysql.password = process.env.MYSQL_PASSWORD;

  // Redis
  if (process.env.REDIS_HOST) config.redis.host = process.env.REDIS_HOST;
  if (process.env.REDIS_PORT) config.redis.port = parseInt(process.env.REDIS_PORT, 10);

  // Admin
  if (process.env.ADMIN_USERNAME) config.admin.username = process.env.ADMIN_USERNAME;
  if (process.env.ADMIN_PASSWORD) config.admin.password = process.env.ADMIN_PASSWORD;
  if (process.env.JWT_SECRET) config.admin.jwtSecret = process.env.JWT_SECRET;

  // Ports
  if (process.env.AD_REPORT_PORT) config.report.adReportPort = parseInt(process.env.AD_REPORT_PORT, 10);
  if (process.env.EVENT_REPORT_PORT) config.report.eventReportPort = parseInt(process.env.EVENT_REPORT_PORT, 10);
  if (process.env.ADMIN_API_PORT) config.adminApiPort = parseInt(process.env.ADMIN_API_PORT, 10);
  if (process.env.AD_REPORT_API_KEY) config.report.adReportApiKey = process.env.AD_REPORT_API_KEY;
  if (process.env.EVENT_REPORT_API_KEY) config.report.eventReportApiKey = process.env.EVENT_REPORT_API_KEY;

  // IP filter
  if (process.env.IP_BLACKLIST) config.ipFilter.blacklist = process.env.IP_BLACKLIST.split(',').filter(Boolean);
  if (process.env.IP_WHITELIST) config.ipFilter.whitelist = process.env.IP_WHITELIST.split(',').filter(Boolean);
}

export function loadConfig(): AppConfig {
  if (cachedConfig) return cachedConfig;

  // Load priority: env var path > config/local.json > config/default.json
  const defaults = loadJson(path.join(CONFIG_PATH, 'default.json'));
  const local = loadJson(path.join(CONFIG_PATH, 'local.json'));

  const config = deepMerge(defaults, local) as AppConfig;

  // Environment variables override everything
  envOverride('ADTRACK', config);

  cachedConfig = config;
  return config;
}

// Allow reload in dev
export function reloadConfig(): AppConfig {
  cachedConfig = null;
  return loadConfig();
}

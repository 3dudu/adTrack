-- adTrack 初始化数据库脚本（用于 Docker Compose 首次启动）
-- 与 knex migration 001_create_tables.ts 保持同步

CREATE DATABASE IF NOT EXISTS adtrack CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE adtrack;

CREATE TABLE IF NOT EXISTS games (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  app_name        VARCHAR(255) NOT NULL,
  app_package_name VARCHAR(255),
  app_store_id    VARCHAR(255),
  platform        ENUM('ios','android','all') DEFAULT 'all',
  status          TINYINT DEFAULT 1,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS ad_networks (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  network_name    VARCHAR(255) NOT NULL,
  network_type    ENUM('facebook','google','tiktok','unity','applovin','custom') NOT NULL,
  config          JSON,
  status          TINYINT DEFAULT 1,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS tracking_channels (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id         BIGINT UNSIGNED NOT NULL,
  network_id      BIGINT UNSIGNED NOT NULL,
  channel_name    VARCHAR(255) NOT NULL,
  api_key         VARCHAR(64) UNIQUE,
  callback_url    VARCHAR(1024),
  campaign_id     VARCHAR(255),
  tracking_params JSON,
  status          TINYINT DEFAULT 1,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  FOREIGN KEY (network_id) REFERENCES ad_networks(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS ad_tracking_events (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id         BIGINT UNSIGNED NOT NULL,
  channel_id      BIGINT UNSIGNED,
  event_type      ENUM('impression','click') NOT NULL,
  device_idfa     VARCHAR(255),
  device_gaid     VARCHAR(255),
  device_oaid     VARCHAR(255),
  device_ip       VARCHAR(45),
  device_ua       VARCHAR(512),
  click_id        VARCHAR(255),
  callback        VARCHAR(2048),
  referrer        VARCHAR(2048),
  campaign_id     VARCHAR(255),
  raw_data        JSON,
  reported_at     DATETIME NOT NULL,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_event (game_id, event_type, reported_at),
  INDEX idx_idfa (device_idfa),
  INDEX idx_gaid (device_gaid),
  INDEX idx_oaid (device_oaid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS game_events (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id         BIGINT UNSIGNED NOT NULL,
  event_name      VARCHAR(255) NOT NULL,
  device_idfa     VARCHAR(255),
  device_gaid     VARCHAR(255),
  device_oaid     VARCHAR(255),
  device_ip       VARCHAR(45),
  user_id         VARCHAR(255),
  event_value     DECIMAL(15,2),
  raw_data        JSON,
  occurred_at     DATETIME NOT NULL,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_event_game (game_id, event_name, occurred_at),
  INDEX idx_idfa (device_idfa),
  INDEX idx_gaid (device_gaid),
  INDEX idx_oaid (device_oaid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS attribution_rules (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id         BIGINT UNSIGNED NOT NULL,
  rule_name       VARCHAR(255) NOT NULL,
  algorithm       VARCHAR(100) NOT NULL DEFAULT 'first-touch',
  algorithm_config JSON,
  trigger_events  JSON NOT NULL,
  priority        INT DEFAULT 0,
  status          TINYINT DEFAULT 1,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_algorithm (algorithm)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS attribution_accumulators (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id         BIGINT UNSIGNED NOT NULL,
  rule_id         BIGINT UNSIGNED NOT NULL,
  device_idfa     VARCHAR(255),
  device_gaid     VARCHAR(255),
  device_oaid     VARCHAR(255),
  event_name      VARCHAR(255) NOT NULL,
  event_count     INT UNSIGNED DEFAULT 0,
  event_sum       DECIMAL(20,2) DEFAULT 0,
  window_start    DATETIME NOT NULL,
  window_end      DATETIME NOT NULL,
  threshold_met   TINYINT(1) DEFAULT 0,
  attributed      TINYINT(1) DEFAULT 0,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_window (game_id, rule_id, device_idfa, device_gaid, device_oaid, event_name, window_start),
  INDEX idx_threshold (game_id, rule_id, threshold_met, attributed)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS attribution_results (
  id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id           BIGINT UNSIGNED NOT NULL,
  channel_id        BIGINT UNSIGNED,
  rule_id           BIGINT UNSIGNED NOT NULL,
  match_type        ENUM('click','impression') NOT NULL,
  match_field       VARCHAR(50) NOT NULL,
  tracking_event_id BIGINT UNSIGNED NOT NULL,
  trigger_event_id  BIGINT UNSIGNED NOT NULL,
  accumulation_snapshot JSON,
  callback_status   ENUM('pending','sent','failed') DEFAULT 'pending',
  callback_url      VARCHAR(1024),
  callback_response TEXT,
  callback_sent_at  DATETIME,
  created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_game_callback (game_id, callback_status),
  INDEX idx_rule_device (game_id, rule_id, match_field),
  INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

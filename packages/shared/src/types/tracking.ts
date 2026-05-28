export type TrackingEventType = 'impression' | 'click';

export interface AdTrackingEvent {
  id: number;
  game_id: number;
  channel_id: number | null;
  event_type: TrackingEventType;
  device_idfa: string | null;
  device_gaid: string | null;
  device_oaid: string | null;            // 系统唯一用户标识
  device_ip: string | null;
  device_ua: string | null;
  click_id: string | null;
  callback: string | null;               // 华为回调参数
  referrer: string | null;               // 广告跟踪标识符
  campaign_id: string | null;
  raw_data: Record<string, unknown> | null;
  reported_at: Date;
  created_at: Date;
}

// 媒体监测上报完整字段（包含华为鲸鸿动能等媒体的监测参数）
export interface TrackEventInput {
  game_id: number;
  channel_id?: number;
  event_type?: TrackingEventType;

  // 设备标识（至少提供一个，OAID 为首选）
  device_idfa?: string;
  device_gaid?: string;
  device_oaid?: string;

  // 设备与网络
  device_ip?: string;
  device_ua?: string;
  os_version?: string;
  network_type?: string;
  screen_width?: number;
  screen_height?: number;

  // 华为特有
  tracking_enabled?: string;
  oaid_md5?: string;
  emui_version?: string;

  // 广告相关
  click_id?: string;
  trace_time?: string;
  transunique_id?: string;
  campaign_id?: string;
  adgroup_id?: string;
  content_id?: string;
  campaign_name?: string;
  adgroup_name?: string;
  content_name?: string;
  corp_id?: string;
  app_id?: string;

  // 回传与跟踪（回传时需带回）
  callback?: string;                     // 华为回调参数
  referrer?: string;                     // 广告跟踪标识符，SRN 回传必需
  deep_link?: string;
  product_id?: string;
  store_id?: string;

  // 媒体信息
  channel?: string;
  publisher_type?: number;
  publisher_app_id?: string;
  log_id?: string;
  first_industry?: string;
  second_industry?: string;
  exp_id?: string;
  dpa_referee?: string;

  // 额外透传
  raw_data?: Record<string, unknown>;
  reported_at?: string;
}

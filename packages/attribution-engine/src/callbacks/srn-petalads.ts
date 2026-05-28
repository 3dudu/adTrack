/**
 * Petal Ads (华为鲸鸿动能) SRN 归因回传接口 v2
 * 文档: 鲸鸿动能 SRN接口 v1.0.8
 *
 * 当归因渠道为 Petal Ads 时，归因结果通过 SRN API 回传给华为，
 * 而不是简单的 GET 回调。
 */

// 区域站点
const SRN_ENDPOINTS: Record<string, string> = {
  europe: 'https://ppscrowd-dre.op.dbankcloud.com/action-lib-track/srn/v2',
  asia_africa: 'https://ppscrowd-dra.op.dbankcloud.com/action-lib-track/srn/v2',
  russia: 'https://ppscrowd-drru.op.dbankcloud.com/action-lib-track/srn/v2',
};

// SRN 转化类型映射（游戏事件 → Petal Ads 转化类型）
// 广告主可通过 channel.tracking_params.conversion_map 自定义
const DEFAULT_CONVERSION_MAP: Record<string, string> = {
  activate: 'activate',
  registration: 'register',
  purchase: 'purchase',
  login: 'custom',
  level_up: 'custom',
  tutorial_complete: 'custom',
};

export interface SRNConfig {
  /** 分析工具提供商名称（必填，由 Petal Ads 分配） */
  channel_name: string;
  /** 区域: europe | asia_africa | russia */
  region?: string;
  /** 自定义转化事件映射 */
  conversion_map?: Record<string, string>;
}

interface SRNRequestBody {
  channel: string;
  link_id?: string;
  oaid?: string;
  tracking_enabled?: string;
  ip: string;
  conversion_type: string;
  conversion_time: string;
  custom_conversion_type?: string;
  conversion_extend?: Record<string, unknown>;
  conversion_params?: string;
  user_agent: string;
  network_type?: string;
  gaid?: string;
  gaid_tracking_enabled?: string;
  referrer?: string;
  app_version?: string;
  app_packagename: string;
}

export function getSrnEndpoint(region?: string): string {
  return SRN_ENDPOINTS[region || 'asia_africa'] || SRN_ENDPOINTS.asia_africa;
}

export function buildSrnRequest(
  srnConfig: SRNConfig,
  params: {
    oaid?: string | null;
    gaid?: string | null;
    device_ip?: string | null;
    user_agent?: string | null;
    event_name: string;
    event_time: Date;
    event_value?: number | null;
    app_package_name?: string | null;
    app_version?: string | null;
    referrer?: string | null;
    /** 媒体监测数据原始字段，优先级高于 params 同名项 */
    raw_data?: Record<string, unknown> | null;
  }
): { url: string; body: SRNRequestBody } {
  const rd = params.raw_data || {};

  const conversionMap = { ...DEFAULT_CONVERSION_MAP, ...(srnConfig.conversion_map || {}) };
  const conversionType = conversionMap[params.event_name] || 'custom';
  const customConversionType = conversionType === 'custom' ? params.event_name : undefined;

  // 从监测数据中读取字段（raw_data 优先级高于 params）
  const oaid = params.oaid || (rd.oaid as string);
  const gaid = params.gaid || (rd.gaid as string);
  const deviceIp = params.device_ip || (rd.ip as string) || '0.0.0.0';
  const userAgent = params.user_agent || (rd.user_agent as string) || 'unknown';
  const referrer = params.referrer || (rd.referrer as string);
  const trackingEnabled = rd.tracking_enabled as string;
  const gaidTrackingEnabled = rd.gaid_tracking_enabled as string;
  const networkType = rd.network_type as string;

  // 时间: 优先取监测数据的 trace_time（华为秒级时间戳），否则用事件时间
  const traceTime = rd.trace_time as string;
  const conversionTime = traceTime || Math.floor(params.event_time.getTime() / 1000).toString();

  const body: SRNRequestBody = {
    channel: srnConfig.channel_name,
    ip: deviceIp,
    conversion_type: conversionType,
    conversion_time: conversionTime,
    user_agent: encodeURIComponent(userAgent),
    app_packagename: params.app_package_name || '',
  };

  // 设备标识
  if (oaid) {
    body.oaid = oaid;
    body.tracking_enabled = trackingEnabled || '1';
  }
  if (gaid) {
    body.gaid = gaid;
    body.gaid_tracking_enabled = gaidTrackingEnabled || '1';
  }
  if (customConversionType) {
    body.custom_conversion_type = customConversionType;
  }

  // 转化扩展信息
  if (params.event_value != null) {
    body.conversion_extend = {
      value: params.event_value,
      currency: 'USD',
    };
  }

  // 可选字段
  if (params.app_version || rd.app_version) body.app_version = (params.app_version || rd.app_version) as string;
  if (referrer) body.referrer = referrer;
  if (networkType) body.network_type = networkType;
  if (rd.link_id) body.link_id = rd.link_id as string;

  return { url: getSrnEndpoint(srnConfig.region), body };
}

export async function sendSrnCallback(
  srnConfig: SRNConfig,
  params: {
    oaid?: string | null;
    gaid?: string | null;
    device_ip?: string | null;
    user_agent?: string | null;
    event_name: string;
    event_time: Date;
    event_value?: number | null;
    app_package_name?: string | null;
    app_version?: string | null;
    referrer?: string | null;
    raw_data?: Record<string, unknown> | null;
  }
): Promise<{ status: number; body: string }> {
  const { url, body } = buildSrnRequest(srnConfig, params);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });

  const responseBody = await response.text();
  return { status: response.status, body: responseBody };
}

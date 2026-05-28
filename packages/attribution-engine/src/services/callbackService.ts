import { getPool } from '../db';
import { sendSrnCallback } from '../callbacks/srn-petalads';
import type { SRNConfig } from '../callbacks/srn-petalads';

/**
 * 查询渠道对应的媒体回报协议配置
 * 优先级: channel.tracking_params > ad_networks.config
 */
async function getCallbackProtocol(
  channelId: number | null
): Promise<{ protocol: string; srnConfig?: SRNConfig }> {
  if (!channelId) return { protocol: 'get' };

  const db = getPool();
  const [rows] = await db.query(
    `SELECT an.config as network_config, tc.tracking_params
     FROM tracking_channels tc
     JOIN ad_networks an ON tc.network_id = an.id
     WHERE tc.id = ?`,
    [channelId]
  );
  const row = (rows as any[])[0];
  if (!row) return { protocol: 'get' };

  // Parse configs (handle both JSON string and parsed object)
  const parseJson = (val: any) => {
    if (!val) return {};
    if (typeof val === 'string') try { return JSON.parse(val); } catch { return {}; }
    return val;
  };

  const networkConfig = parseJson(row.network_config);
  const trackingParams = parseJson(row.tracking_params);

  // Channel-level overrides take precedence over network-level config
  // First check if channel explicitly sets a protocol
  const channelProtocol = trackingParams.callback_protocol;
  const networkProtocol = networkConfig.callback_protocol;
  const protocol = channelProtocol || networkProtocol || 'get';

  // Merge SRN config: channel overrides network
  const networkSrn = networkConfig.srn || {};
  const channelSrn = trackingParams.srn || {};
  const srnConfig: SRNConfig = {
    channel_name: channelSrn.channel_name || networkSrn.channel_name || '',
    region: channelSrn.region || networkSrn.region || 'asia_africa',
    conversion_map: channelSrn.conversion_map || networkSrn.conversion_map,
  };

  return { protocol, srnConfig: protocol === 'srn_petalads' ? srnConfig : undefined };
}

export async function processCallback(
  attributionResultId: number,
  callbackUrl: string,
  channelId?: number | null,
  extra?: {
    oaid?: string | null;
    gaid?: string | null;
    device_ip?: string | null;
    user_agent?: string | null;
    event_name?: string;
    event_time?: Date;
    event_value?: number | null;
    app_package_name?: string | null;
    app_version?: string | null;
    referrer?: string | null;
    raw_data?: Record<string, unknown> | null;
  }
): Promise<void> {
  const db = getPool();

  try {
    // Resolve callback protocol from media config
    const { protocol, srnConfig } = await getCallbackProtocol(channelId || null);

    if (protocol === 'srn_petalads' && srnConfig) {
      // --- Petal Ads SRN protocol ---
      const result = await sendSrnCallback(srnConfig, {
        oaid: extra?.oaid || null,
        gaid: extra?.gaid || null,
        device_ip: extra?.device_ip || null,
        user_agent: extra?.user_agent || null,
        event_name: extra?.event_name || 'activate',
        event_time: extra?.event_time || new Date(),
        event_value: extra?.event_value || null,
        app_package_name: extra?.app_package_name || null,
        app_version: extra?.app_version || null,
        referrer: extra?.referrer || null,
        raw_data: extra?.raw_data || null,
      });

      const responseText = `SRN ${result.status}: ${result.body}`;

      if (result.status >= 200 && result.status < 300) {
        await db.execute(
          `UPDATE attribution_results
           SET callback_status = 'sent', callback_response = ?, callback_sent_at = NOW()
           WHERE id = ?`,
          [responseText.slice(0, 1000), attributionResultId]
        );
      } else {
        throw new Error(`SRN callback failed: ${result.status} ${result.body}`);
      }
    } else if (callbackUrl) {
      // --- Standard GET callback ---
      const response = await fetch(callbackUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(10000),
      });
      const responseText = await response.text();

      await db.execute(
        `UPDATE attribution_results
         SET callback_status = 'sent', callback_response = ?, callback_sent_at = NOW()
         WHERE id = ?`,
        [responseText.slice(0, 1000), attributionResultId]
      );
    } else {
      // No callback URL and no SRN — mark done
      await db.execute(
        `UPDATE attribution_results
         SET callback_status = 'sent', callback_response = 'no callback configured', callback_sent_at = NOW()
         WHERE id = ?`,
        [attributionResultId]
      );
    }
  } catch (err: any) {
    console.error(`[callbackService] callback failed for result ${attributionResultId}:`, err.message);

    await db.execute(
      `UPDATE attribution_results
       SET callback_status = 'failed', callback_response = ?, callback_sent_at = NOW()
       WHERE id = ?`,
      [err.message?.slice(0, 1000) || 'Unknown error', attributionResultId]
    );

    throw err;
  }
}

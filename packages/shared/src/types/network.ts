export type NetworkType = 'facebook' | 'google' | 'tiktok' | 'unity' | 'applovin' | 'custom';

export type CallbackProtocol = 'get' | 'srn_petalads';

// ad_networks.config 结构
export interface NetworkConfig {
  /** 回报协议类型: get(默认GET回调) | srn_petalads(华为鲸鸿动能SRN) */
  callback_protocol?: CallbackProtocol;
  /** SRN 协议配置（仅 callback_protocol=srn_petalads 时生效） */
  srn?: {
    /** SRN 渠道名称（Petal Ads 分配） */
    channel_name: string;
    /** 区域: europe | asia_africa | russia */
    region?: string;
    /** 游戏事件到转化类型的映射 */
    conversion_map?: Record<string, string>;
  };
  /** 其他媒体通用配置 */
  [key: string]: unknown;
}

export interface AdNetwork {
  id: number;
  network_name: string;
  network_type: NetworkType;
  config: NetworkConfig | null;
  status: number;
  created_at: Date;
  updated_at: Date;
}

export interface CreateNetworkInput {
  network_name: string;
  network_type: NetworkType;
  config?: NetworkConfig;
}

export interface UpdateNetworkInput extends Partial<CreateNetworkInput> {
  status?: number;
}

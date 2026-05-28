export interface TrackingChannel {
  id: number;
  game_id: number;
  network_id: number;
  channel_name: string;
  api_key: string | null;           // 监测接口鉴权密钥，每个游戏每个媒体独立
  callback_url: string | null;
  campaign_id: string | null;
  tracking_params: Record<string, unknown> | null;
  status: number;
  created_at: Date;
  updated_at: Date;
}

export interface CreateChannelInput {
  game_id: number;
  network_id: number;
  channel_name: string;
  api_key?: string;                 // 不传则自动生成
  callback_url?: string;
  campaign_id?: string;
  tracking_params?: Record<string, unknown>;
}

export interface UpdateChannelInput extends Partial<CreateChannelInput> {
  status?: number;
}

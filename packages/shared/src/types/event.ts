export interface GameEvent {
  id: number;
  game_id: number;
  event_name: string;
  device_idfa: string | null;
  device_gaid: string | null;
  device_oaid: string | null;
  device_ip: string | null;
  user_id: string | null;
  event_value: number | null;
  raw_data: Record<string, unknown> | null;
  occurred_at: Date;
  created_at: Date;
}

export interface ReportEventInput {
  game_id: number;
  event_name: string;
  device_idfa?: string;
  device_gaid?: string;
  device_oaid?: string;
  device_ip?: string;
  user_id?: string;
  event_value?: number;
  raw_data?: Record<string, unknown>;
  occurred_at: string;
}

// MatchField represents the device identifier field used for matching
export type MatchField = 'device_idfa' | 'device_gaid' | 'device_oaid';

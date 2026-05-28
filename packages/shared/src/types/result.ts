export type CallbackStatus = 'pending' | 'sent' | 'failed';

export interface AttributionResult {
  id: number;
  game_id: number;
  channel_id: number | null;
  rule_id: number;
  match_type: 'click' | 'impression';
  match_field: string;
  tracking_event_id: number;
  trigger_event_id: number;
  accumulation_snapshot: Record<string, { count: number; sum?: number }> | null;
  callback_status: CallbackStatus;
  callback_url: string | null;
  callback_response: string | null;
  callback_sent_at: Date | null;
  created_at: Date;
}

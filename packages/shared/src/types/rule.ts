export interface AttributionRule {
  id: number;
  game_id: number;
  rule_name: string;
  algorithm: string;
  algorithm_config: unknown;
  trigger_events: string[];
  priority: number;
  status: number;
  created_at: Date;
  updated_at: Date;
}

export interface CreateRuleInput {
  rule_name: string;
  algorithm: string;
  algorithm_config: unknown;
  trigger_events: string[];
  priority?: number;
}

export interface UpdateRuleInput extends Partial<CreateRuleInput> {
  status?: number;
}

// --- Algorithm-specific config types ---

export interface FirstTouchConfig {
  match_fields: string[];
  click_lookback_window: number;
  impression_lookback_window: number;
}

export interface EventAccumulatorConfig {
  match_fields: string[];
  click_lookback_window: number;
  impression_lookback_window: number;
  accumulation: AccumulationConfig;
}

export interface AccumulationConfig {
  time_window: number;
  logic: 'all' | 'any';
  counters: AccumulationCounter[];
}

export interface AccumulationCounter {
  event_name: string;
  type: 'count' | 'sum';
  field?: string;
  operator: 'gte' | 'gt' | 'eq' | 'lte' | 'lt';
  threshold: number;
}

import type { GameEvent, AttributionRule } from '@adtrack/shared';
import type mysql from 'mysql2/promise';

export interface AlgorithmExecuteParams {
  gameEvent: GameEvent;
  gameId: number;
  rule: AttributionRule;
  db: mysql.Pool;
}

export interface AlgorithmMatchResult {
  matched: boolean;
  match_type?: 'click' | 'impression';
  match_field?: string;
  tracking_event_id?: number;
  channel_id?: number | null;
  metadata?: Record<string, unknown>;
}

export interface AlgorithmInfo {
  name: string;
  description: string;
  configSchema: Record<string, unknown>;
}

export interface AttributionAlgorithm {
  readonly info: AlgorithmInfo;

  validateConfig(config: unknown): boolean;
  execute(params: AlgorithmExecuteParams): Promise<AlgorithmMatchResult | null>;
}

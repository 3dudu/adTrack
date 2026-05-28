import { describe, it, expect } from 'vitest';
import { EventAccumulatorAlgorithm } from '../event-accumulator';

describe('EventAccumulatorAlgorithm', () => {
  const algo = new EventAccumulatorAlgorithm();

  describe('validateConfig', () => {
    it('should accept valid config', () => {
      const config = {
        match_fields: ['device_idfa', 'device_gaid'],
        click_lookback_window: 2592000,
        accumulation: {
          time_window: 604800,
          logic: 'all',
          counters: [
            { event_name: 'registration', type: 'count', operator: 'gte', threshold: 1 },
          ],
        },
      };
      expect(algo.validateConfig(config)).toBe(true);
    });

    it('should reject config without accumulation', () => {
      expect(algo.validateConfig({ match_fields: ['idfa'] })).toBe(false);
    });

    it('should reject config with empty counters', () => {
      const config = {
        match_fields: ['device_idfa'],
        accumulation: {
          time_window: 604800,
          logic: 'all',
          counters: [],
        },
      };
      expect(algo.validateConfig(config)).toBe(false);
    });

    it('should reject null config', () => {
      expect(algo.validateConfig(null)).toBe(false);
    });
  });

  describe('info', () => {
    it('should have correct name', () => {
      expect(algo.info.name).toBe('event-accumulator');
    });

    it('should have configSchema with required fields', () => {
      expect(algo.info.configSchema).toBeDefined();
      const schema = algo.info.configSchema as any;
      expect(schema.required).toContain('match_fields');
      expect(schema.required).toContain('accumulation');
    });
  });
});

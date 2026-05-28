import { describe, it, expect } from 'vitest';
import { FirstTouchAlgorithm } from '../first-touch';

describe('FirstTouchAlgorithm', () => {
  const algo = new FirstTouchAlgorithm();

  describe('validateConfig', () => {
    it('should accept valid config', () => {
      const config = {
        match_fields: ['device_idfa', 'device_gaid'],
        click_lookback_window: 2592000,
        impression_lookback_window: 86400,
      };
      expect(algo.validateConfig(config)).toBe(true);
    });

    it('should reject config without match_fields', () => {
      expect(algo.validateConfig({})).toBe(false);
    });

    it('should reject config with empty match_fields', () => {
      expect(algo.validateConfig({ match_fields: [] })).toBe(false);
    });

    it('should reject null config', () => {
      expect(algo.validateConfig(null)).toBe(false);
    });
  });

  describe('info', () => {
    it('should have correct name', () => {
      expect(algo.info.name).toBe('first-touch');
    });

    it('should have configSchema', () => {
      expect(algo.info.configSchema).toBeDefined();
      const schema = algo.info.configSchema as any;
      expect(schema.required).toContain('match_fields');
    });
  });
});

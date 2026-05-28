import { Router } from 'express';

// This endpoint returns info about registered attribution algorithms.
// In a real deployment, this would query the attribution-engine service or
// read from a shared registry. For now we return built-in algorithms statically.
const algorithms = [
  {
    name: 'first-touch',
    description: 'First-touch attribution: match the earliest click or impression within the lookback window',
    configSchema: {
      type: 'object',
      properties: {
        match_fields: {
          type: 'array',
          items: { type: 'string', enum: ['device_idfa', 'device_gaid', 'device_oaid'] },
          description: 'Device identifier fields to use for matching',
        },
        click_lookback_window: { type: 'number', description: 'Click lookback window in seconds (default: 30 days)' },
        impression_lookback_window: { type: 'number', description: 'Impression lookback window in seconds (default: 1 day)' },
      },
      required: ['match_fields'],
    },
  },
  {
    name: 'event-accumulator',
    description: 'Accumulated attribution: trigger attribution when game events reach configured thresholds',
    configSchema: {
      type: 'object',
      properties: {
        match_fields: {
          type: 'array',
          items: { type: 'string', enum: ['device_idfa', 'device_gaid', 'device_oaid'] },
        },
        click_lookback_window: { type: 'number' },
        impression_lookback_window: { type: 'number' },
        accumulation: {
          type: 'object',
          properties: {
            time_window: { type: 'number', description: 'Accumulation window in seconds' },
            logic: { type: 'string', enum: ['all', 'any'], description: 'AND/OR logic for counters' },
            counters: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  event_name: { type: 'string' },
                  type: { type: 'string', enum: ['count', 'sum'] },
                  operator: { type: 'string', enum: ['gte', 'gt', 'eq', 'lte', 'lt'] },
                  threshold: { type: 'number' },
                },
                required: ['event_name', 'type', 'operator', 'threshold'],
              },
            },
          },
          required: ['time_window', 'logic', 'counters'],
        },
      },
      required: ['match_fields', 'accumulation'],
    },
  },
];

const router = Router();

router.get('/api/v1/algorithms', (_req, res) => {
  res.json({ code: 0, message: 'ok', data: algorithms });
});

export default router;

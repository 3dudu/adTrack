export const DEFAULT_CLICK_LOOKBACK_WINDOW = 2592000;    // 30 days
export const DEFAULT_IMPRESSION_LOOKBACK_WINDOW = 86400; // 1 day
export const DEFAULT_MATCH_FIELDS = ['idfa', 'gaid', 'oaid'];

export const CALLBACK_MAX_RETRIES = 3;
export const CALLBACK_TIMEOUT_MS = 10000;

export const QUEUE_NAMES = {
  GAME_EVENT_MATCH: 'attribution-game-event-match',
  ATTRIBUTION_CALLBACK: 'attribution-callback',
} as const;

export const STATUS = {
  ACTIVE: 1,
  INACTIVE: 0,
} as const;

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
} as const;

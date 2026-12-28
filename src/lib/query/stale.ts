/** All queries treat data as stale immediately — every fetch hits the API. */
export const STALE = {
  lookup: 0,
  search: 0,
  detail: 0,
  report: 0,
} as const;
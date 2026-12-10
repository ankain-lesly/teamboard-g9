export const OVERVIEW_STATS_CACHE_OPTIONS = {
  staleTime: 5 * 60 * 1000, // 5 minutes fresh cache
  gcTime: 15 * 60 * 1000, // 15 minutes retained in memory
  refetchOnWindowFocus: false,
} as const;

export const WORKSPACE_COUNTS_QUERY_KEY = ['workspace', 'counts'] as const;

export const OVERVIEW_QUERY_KEYS = {
  all: ['overview'] as const,
  activity: ['overview', 'activity'] as const,
  calendarRoot: ['overview', 'calendar'] as const,
  calendarMonth: (monthKey: string) => ['overview', 'calendar', monthKey] as const,
  digest: ['overview', 'digest'] as const,
  headcount: ['overview', 'headcount'] as const,
  notices: ['overview', 'notices'] as const,
} as const;

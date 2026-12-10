import { useQuery } from '@tanstack/react-query';
import { ApiResponse, OverviewNoticesPayload } from '@/lib/types';
import { mockAnnouncements, simulateLatency } from '../mockDb';
import { computeWorkspaceCoverageScore } from './helpers';
import {
  OVERVIEW_QUERY_KEYS,
  OVERVIEW_STATS_CACHE_OPTIONS,
} from './keys';

export function buildOverviewNotices(): OverviewNoticesPayload {
  const recentNotices = [...mockAnnouncements].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return {
    workspaceScore: computeWorkspaceCoverageScore(),
    recentNotices,
  };
}

export function useOverviewNoticesQuery() {
  return useQuery({
    queryKey: OVERVIEW_QUERY_KEYS.notices,
    queryFn: () =>
      simulateLatency<ApiResponse<OverviewNoticesPayload>>(
        { data: buildOverviewNotices() },
        120
      ),
    ...OVERVIEW_STATS_CACHE_OPTIONS,
  });
}

import { useQuery } from '@tanstack/react-query';
import { ApiResponse, OverviewNoticesPayload } from '@/lib/types';
import { apiRequest } from '../client';
import {
  ApiAnnouncement,
  LaravelPaginatedResponse,
  mapAnnouncement,
} from '../mappers';
import { computeWorkspaceCoverageScore } from './helpers';
import {
  OVERVIEW_QUERY_KEYS,
  OVERVIEW_STATS_CACHE_OPTIONS,
} from './keys';
import { fetchDashboardStats } from './liveData';

export async function buildOverviewNotices(): Promise<OverviewNoticesPayload> {
  const [stats, annRes] = await Promise.all([
    fetchDashboardStats(),
    apiRequest<LaravelPaginatedResponse<ApiAnnouncement>>('/announcements', {
      query: { per_page: 20 },
    }),
  ]);

  const recentNotices = annRes.data.map(mapAnnouncement);

  return {
    workspaceScore: computeWorkspaceCoverageScore(stats),
    recentNotices,
  };
}

export function useOverviewNoticesQuery() {
  return useQuery({
    queryKey: OVERVIEW_QUERY_KEYS.notices,
    queryFn: async (): Promise<ApiResponse<OverviewNoticesPayload>> => ({
      data: await buildOverviewNotices(),
    }),
    ...OVERVIEW_STATS_CACHE_OPTIONS,
  });
}

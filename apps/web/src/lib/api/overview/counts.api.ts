import { useQuery } from '@tanstack/react-query';
import { ApiResponse, WorkspaceCountsPayload } from '@/lib/types';
import {
  OVERVIEW_STATS_CACHE_OPTIONS,
  WORKSPACE_COUNTS_QUERY_KEY,
} from './keys';
import { fetchDashboardStats } from './liveData';

export async function buildWorkspaceCounts(): Promise<WorkspaceCountsPayload> {
  const stats = await fetchDashboardStats();

  return {
    activeEmployeesCount: stats.active_employees,
    totalAnnouncementsCount: stats.total_announcements,
    totalDocumentsCount: stats.total_documents,
    totalDepartmentsCount: stats.total_departments,
    openFeedbackCount: stats.total_feedback,
  };
}

export function useWorkspaceCountsQuery() {
  return useQuery({
    queryKey: WORKSPACE_COUNTS_QUERY_KEY,
    queryFn: async (): Promise<ApiResponse<WorkspaceCountsPayload>> => ({
      data: await buildWorkspaceCounts(),
    }),
    ...OVERVIEW_STATS_CACHE_OPTIONS,
  });
}

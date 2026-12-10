import { useQuery } from '@tanstack/react-query';
import { ApiResponse, OverviewDigestPayload } from '@/lib/types';
import { apiRequest } from '../client';
import {
  ApiDepartment,
  LaravelPaginatedResponse,
  mapDepartmentWithCount,
} from '../mappers';
import {
  computeWorkspaceCoverageScore,
  formatStorageShort,
} from './helpers';
import {
  OVERVIEW_QUERY_KEYS,
  OVERVIEW_STATS_CACHE_OPTIONS,
} from './keys';
import { fetchDashboardStats } from './liveData';

export async function buildOverviewDigest(): Promise<OverviewDigestPayload> {
  const [stats, deptRes] = await Promise.all([
    fetchDashboardStats(),
    apiRequest<LaravelPaginatedResponse<ApiDepartment>>('/departments', {
      query: { per_page: 100 },
    }),
  ]);

  const departments = deptRes.data
    .map(mapDepartmentWithCount)
    .sort((a, b) => b.employeeCount - a.employeeCount);
  const largestDept = departments[0];
  const workspaceScore = computeWorkspaceCoverageScore(stats);

  const shortText = `${stats.active_employees} active teammates across ${stats.total_departments} departments, with ${stats.pinned_announcements} pinned company notices and ${stats.total_documents} shared documents (${formatStorageShort(stats.total_storage_bytes)}).`;
  const fullText = `${shortText} ${
    largestDept
      ? `${largestDept.name} is our largest team (${largestDept.employeeCount} active). `
      : ''
  }Board coverage stands at ${workspaceScore}/100 with ${stats.total_feedback} feedback items logged.`;

  return {
    digest: {
      shortText,
      fullText,
      pinnedNoticesCount: stats.pinned_announcements,
      activeEmployeesCount: stats.active_employees,
      totalEmployeesCount: stats.total_employees,
      totalDepartmentsCount: stats.total_departments,
      totalDocumentsCount: stats.total_documents,
      totalStorageBytes: stats.total_storage_bytes,
      feedbackCount: stats.total_feedback,
    },
  };
}

export function useOverviewDigestQuery() {
  return useQuery({
    queryKey: OVERVIEW_QUERY_KEYS.digest,
    queryFn: async (): Promise<ApiResponse<OverviewDigestPayload>> => ({
      data: await buildOverviewDigest(),
    }),
    ...OVERVIEW_STATS_CACHE_OPTIONS,
  });
}

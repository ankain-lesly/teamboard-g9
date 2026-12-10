import { useQuery } from '@tanstack/react-query';
import { ApiResponse, WorkspaceCountsPayload } from '@/lib/types';
import { getWorkspaceDocumentsSnapshot } from '../documents.api';
import {
  mockAnnouncements,
  mockDepartments,
  mockEmployees,
  mockFeedbackEntries,
  simulateLatency,
} from '../mockDb';
import {
  OVERVIEW_STATS_CACHE_OPTIONS,
  WORKSPACE_COUNTS_QUERY_KEY,
} from './keys';

export function buildWorkspaceCounts(): WorkspaceCountsPayload {
  return {
    activeEmployeesCount: mockEmployees.filter((e) => e.user.isActive).length,
    totalAnnouncementsCount: mockAnnouncements.length,
    totalDocumentsCount: getWorkspaceDocumentsSnapshot().length,
    totalDepartmentsCount: mockDepartments.length,
    openFeedbackCount: mockFeedbackEntries.length,
  };
}

export function useWorkspaceCountsQuery() {
  return useQuery({
    queryKey: WORKSPACE_COUNTS_QUERY_KEY,
    queryFn: () =>
      simulateLatency<ApiResponse<WorkspaceCountsPayload>>(
        { data: buildWorkspaceCounts() },
        70
      ),
    ...OVERVIEW_STATS_CACHE_OPTIONS,
  });
}

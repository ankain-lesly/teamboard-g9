import { useQuery } from '@tanstack/react-query';
import { ApiResponse, OverviewDigestPayload } from '@/lib/types';
import { getWorkspaceDocumentsSnapshot } from '../documents.api';
import {
  mockAnnouncements,
  mockDepartments,
  mockEmployees,
  mockFeedbackEntries,
  simulateLatency,
} from '../mockDb';
import {
  computeWorkspaceCoverageScore,
  formatStorageShort,
} from './helpers';
import {
  OVERVIEW_QUERY_KEYS,
  OVERVIEW_STATS_CACHE_OPTIONS,
} from './keys';

export function buildOverviewDigest(): OverviewDigestPayload {
  const activeEmployees = mockEmployees.filter((e) => e.user.isActive);
  const pinnedNotices = mockAnnouncements.filter((a) => a.isPinned);
  const docs = getWorkspaceDocumentsSnapshot();
  const totalStorageBytes = docs.reduce((sum, d) => sum + d.fileSize, 0);
  const workspaceScore = computeWorkspaceCoverageScore();

  const deptCounts = mockDepartments
    .map((dept) => ({
      name: dept.name,
      count: activeEmployees.filter((e) => e.departmentId === dept.id).length,
    }))
    .sort((a, b) => b.count - a.count);
  const largestDept = deptCounts[0];

  const shortText = `${activeEmployees.length} active teammates across ${mockDepartments.length} departments, with ${pinnedNotices.length} pinned company notices and ${docs.length} shared documents (${formatStorageShort(totalStorageBytes)}).`;
  const fullText = `${shortText} ${
    largestDept ? `${largestDept.name} is our largest team (${largestDept.count} active). ` : ''
  }Board coverage stands at ${workspaceScore}/100 with ${mockFeedbackEntries.length} open feedback items logged.`;

  return {
    digest: {
      shortText,
      fullText,
      pinnedNoticesCount: pinnedNotices.length,
      activeEmployeesCount: activeEmployees.length,
      totalEmployeesCount: mockEmployees.length,
      totalDepartmentsCount: mockDepartments.length,
      totalDocumentsCount: docs.length,
      totalStorageBytes,
      feedbackCount: mockFeedbackEntries.length,
    },
  };
}

export function useOverviewDigestQuery() {
  return useQuery({
    queryKey: OVERVIEW_QUERY_KEYS.digest,
    queryFn: () =>
      simulateLatency<ApiResponse<OverviewDigestPayload>>(
        { data: buildOverviewDigest() },
        110
      ),
    ...OVERVIEW_STATS_CACHE_OPTIONS,
  });
}

import { useQuery } from '@tanstack/react-query';
import { apiRequest } from './client';
import { LaravelPaginatedResponse, mapPaginationMeta } from './mappers';

export interface ActivityLogDepartment {
  id: string;
  name: string;
}

export interface ActivityLogActor {
  id: string;
  fullName: string;
  email: string;
}

export interface ActivityLog {
  id: string;
  actor: ActivityLogActor | null;
  department: ActivityLogDepartment | null;
  action: string;
  subjectType: string | null;
  subjectId: string | null;
  summary: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface ActivityLogFilters {
  departmentId?: string;
  action?: string;
  search?: string;
  page?: number;
  perPage?: number;
}

interface ApiActivityLog {
  id: string;
  actor: { id: string; full_name: string; email: string } | null;
  department: { id: string; name: string } | null;
  action: string;
  subject_type: string | null;
  subject_id: string | null;
  summary: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export const ACTIVITY_LOGS_QUERY_KEY = ['activity-logs'] as const;

export function useActivityLogsQuery(filters: ActivityLogFilters = {}) {
  return useQuery({
    queryKey: [...ACTIVITY_LOGS_QUERY_KEY, filters],
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const response = await apiRequest<
        LaravelPaginatedResponse<ApiActivityLog>
      >('/activity-logs', {
        query: {
          department_id: filters.departmentId,
          action: filters.action,
          search: filters.search?.trim() || undefined,
          page: filters.page,
          per_page: filters.perPage ?? 20,
        },
      });

      return {
        data: response.data.map((log) => ({
          id: log.id,
          actor: log.actor
            ? {
                id: log.actor.id,
                fullName: log.actor.full_name,
                email: log.actor.email,
              }
            : null,
          department: log.department,
          action: log.action,
          subjectType: log.subject_type,
          subjectId: log.subject_id,
          summary: log.summary,
          metadata: log.metadata,
          createdAt: log.created_at,
        })),
        meta: mapPaginationMeta(response.meta),
      };
    },
  });
}

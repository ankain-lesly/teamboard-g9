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

function escapeCsvValue(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function formatMetadata(metadata: Record<string, unknown> | null): string {
  if (!metadata) return '';
  return Object.entries(metadata)
    .filter(([, value]) => value !== null)
    .map(([key, value]) => `${key}: ${String(value)}`)
    .join('; ');
}

export async function exportActivityLogsCsv(
  filters: Omit<ActivityLogFilters, 'page' | 'perPage'> = {}
): Promise<number> {
  const rows: ApiActivityLog[] = [];
  let page = 1;
  let totalPages = 1;

  do {
    const response = await apiRequest<LaravelPaginatedResponse<ApiActivityLog>>(
      '/activity-logs',
      {
        query: {
          department_id: filters.departmentId,
          action: filters.action,
          search: filters.search?.trim() || undefined,
          page,
          per_page: 100,
        },
      }
    );
    rows.push(...response.data);
    totalPages = response.meta.last_page;
    page += 1;
  } while (page <= totalPages);

  const headers = [
    'Timestamp',
    'Actor',
    'Actor Email',
    'Department',
    'Action',
    'Summary',
    'Subject Type',
    'Subject ID',
    'Metadata',
  ];
  const csvRows = rows.map((log) =>
    [
      log.created_at,
      log.actor?.full_name ?? 'System',
      log.actor?.email ?? '',
      log.department?.name ?? 'Company-wide',
      log.action,
      log.summary,
      log.subject_type ?? '',
      log.subject_id ?? '',
      formatMetadata(log.metadata),
    ].map(escapeCsvValue).join(',')
  );
  const csv = `\uFEFF${headers.map(escapeCsvValue).join(',')}\r\n${csvRows.join('\r\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const date = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `teamboard-activity-logs-${date}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);

  return rows.length;
}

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

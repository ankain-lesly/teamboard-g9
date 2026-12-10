import { useQuery } from '@tanstack/react-query';
import {
  AnnouncementWithRelations,
  ApiResponse,
  DepartmentWithCount,
  DocumentWithRelations,
  EmployeeWithRelations,
} from '@/lib/types';
import { apiRequest } from './client';
import {
  ApiAnnouncement,
  ApiDepartment,
  ApiDocument,
  ApiEmployeeProfile,
  LaravelPaginatedResponse,
  mapAnnouncement,
  mapDepartmentWithCount,
  mapDocument,
  mapEmployee,
} from './mappers';

export const SEARCH_QUERY_KEY = ['search'] as const;

export type SearchScope =
  | 'all'
  | 'people'
  | 'notices'
  | 'documents'
  | 'departments';

export interface GlobalSearchPayload {
  query: string;
  employees: EmployeeWithRelations[];
  announcements: AnnouncementWithRelations[];
  documents: DocumentWithRelations[];
  departments: DepartmentWithCount[];
  totalCount: number;
}

export async function runGlobalSearch(
  rawQuery: string
): Promise<GlobalSearchPayload> {
  const trimmed = rawQuery.trim();
  const q = trimmed.toLowerCase();
  if (!q) {
    return {
      query: '',
      employees: [],
      announcements: [],
      documents: [],
      departments: [],
      totalCount: 0,
    };
  }

  const [empRes, annRes, docRes, deptRes] = await Promise.all([
    apiRequest<LaravelPaginatedResponse<ApiEmployeeProfile>>('/employees', {
      query: { search: trimmed, per_page: 6 },
    }).catch(() => ({ data: [] as ApiEmployeeProfile[] })),
    apiRequest<LaravelPaginatedResponse<ApiAnnouncement>>('/announcements', {
      query: { search: trimmed, per_page: 6 },
    }).catch(() => ({ data: [] as ApiAnnouncement[] })),
    apiRequest<LaravelPaginatedResponse<ApiDocument>>('/documents', {
      query: { per_page: 50 },
    }).catch(() => ({ data: [] as ApiDocument[] })),
    apiRequest<LaravelPaginatedResponse<ApiDepartment>>('/departments', {
      query: { per_page: 100 },
    }).catch(() => ({ data: [] as ApiDepartment[] })),
  ]);

  const employees = empRes.data.map((e) => mapEmployee(e)).slice(0, 6);
  const announcements = annRes.data.map(mapAnnouncement).slice(0, 6);
  const documents = docRes.data
    .map(mapDocument)
    .filter((doc) => {
      const uploader = doc.uploadedBy?.profile
        ? `${doc.uploadedBy.profile.firstName} ${doc.uploadedBy.profile.lastName}`.toLowerCase()
        : doc.uploadedBy?.email.toLowerCase() ?? '';
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.fileName.toLowerCase().includes(q) ||
        doc.category.name.toLowerCase().includes(q) ||
        doc.mimeType.toLowerCase().includes(q) ||
        uploader.includes(q)
      );
    })
    .slice(0, 6);

  const departments = deptRes.data
    .map(mapDepartmentWithCount)
    .filter(
      (dept) =>
        dept.name.toLowerCase().includes(q) ||
        (dept.description ?? '').toLowerCase().includes(q)
    )
    .slice(0, 6);

  return {
    query: trimmed,
    employees,
    announcements,
    documents,
    departments,
    totalCount:
      employees.length +
      announcements.length +
      documents.length +
      departments.length,
  };
}

export function useGlobalSearchQuery(query: string, enabled: boolean) {
  const normalized = query.trim().toLowerCase();

  return useQuery({
    queryKey: [...SEARCH_QUERY_KEY, normalized],
    queryFn: async (): Promise<ApiResponse<GlobalSearchPayload>> => ({
      data: await runGlobalSearch(normalized),
    }),
    enabled: enabled && normalized.length > 0,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
}

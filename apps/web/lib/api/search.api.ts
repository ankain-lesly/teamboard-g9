import { useQuery } from '@tanstack/react-query';
import {
  AnnouncementWithRelations,
  ApiResponse,
  DepartmentWithCount,
  DocumentWithRelations,
  EmployeeWithRelations,
} from '@/lib/types';
import { getWorkspaceDocumentsSnapshot } from './documents.api';
import {
  mockAnnouncements,
  mockDepartments,
  mockEmployees,
  simulateLatency,
} from './mockDb';

export const SEARCH_QUERY_KEY = ['search'] as const;

export type SearchScope = 'all' | 'people' | 'notices' | 'documents' | 'departments';

export interface GlobalSearchPayload {
  query: string;
  employees: EmployeeWithRelations[];
  announcements: AnnouncementWithRelations[];
  documents: DocumentWithRelations[];
  departments: DepartmentWithCount[];
  totalCount: number;
}

export function runGlobalSearch(rawQuery: string): GlobalSearchPayload {
  const q = rawQuery.trim().toLowerCase();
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

  const employees = mockEmployees
    .filter((emp) => {
      const fullName = `${emp.firstName} ${emp.lastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        emp.jobTitle.toLowerCase().includes(q) ||
        emp.user.email.toLowerCase().includes(q) ||
        emp.department.name.toLowerCase().includes(q)
      );
    })
    .slice(0, 6);

  const announcements = [...mockAnnouncements]
    .filter((ann) => {
      const author = ann.author.profile
        ? `${ann.author.profile.firstName} ${ann.author.profile.lastName}`.toLowerCase()
        : ann.author.email.toLowerCase();
      const dept = ann.department?.name.toLowerCase() ?? 'company-wide';
      return (
        ann.title.toLowerCase().includes(q) ||
        ann.content.toLowerCase().includes(q) ||
        dept.includes(q) ||
        author.includes(q) ||
        (q === 'pinned' && ann.isPinned)
      );
    })
    .sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    })
    .slice(0, 6);

  const documents = getWorkspaceDocumentsSnapshot()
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
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 6);

  const departments: DepartmentWithCount[] = mockDepartments
    .filter(
      (dept) =>
        dept.name.toLowerCase().includes(q) ||
        (dept.description ?? '').toLowerCase().includes(q)
    )
    .map((dept) => ({
      ...dept,
      employeeCount: mockEmployees.filter(
        (e) => e.departmentId === dept.id && e.user.isActive
      ).length,
      announcementCount: mockAnnouncements.filter(
        (a) => a.departmentId === dept.id
      ).length,
    }))
    .slice(0, 6);

  return {
    query: rawQuery.trim(),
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
    queryFn: () =>
      simulateLatency<ApiResponse<GlobalSearchPayload>>(
        { data: runGlobalSearch(normalized) },
        150
      ),
    enabled: enabled && normalized.length > 0,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
}

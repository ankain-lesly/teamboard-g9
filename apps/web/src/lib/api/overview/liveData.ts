import {
  AnnouncementWithRelations,
  DepartmentWithCount,
  DocumentCategory,
  DocumentWithRelations,
  FeedbackEntry,
} from '@/lib/types';
import { apiRequest } from '../client';
import {
  ApiAnnouncement,
  ApiDepartment,
  ApiDocument,
  ApiDocumentCategory,
  ApiFeedback,
  LaravelPaginatedResponse,
  mapAnnouncement,
  mapDepartmentWithCount,
  mapDocument,
  mapDocumentCategory,
  mapFeedback,
} from '../mappers';

export interface ApiDashboardStats {
  total_employees: number;
  active_employees: number;
  total_departments: number;
  total_announcements: number;
  pinned_announcements: number;
  total_documents: number;
  total_document_categories: number;
  total_storage_bytes: number;
  total_feedback: number;
  role_counts: {
    admin: number;
    employee: number;
    viewer: number;
  };
}

export interface LiveOverviewSnapshot {
  stats: ApiDashboardStats;
  departments: DepartmentWithCount[];
  announcements: AnnouncementWithRelations[];
  documents: DocumentWithRelations[];
  categories: DocumentCategory[];
  feedback: FeedbackEntry[];
}

export async function fetchDashboardStats(): Promise<ApiDashboardStats> {
  const res = await apiRequest<{ data: ApiDashboardStats }>('/dashboard/stats');
  return res.data;
}

export async function fetchLiveOverviewSnapshot(): Promise<LiveOverviewSnapshot> {
  const [stats, deptRes, annRes, docRes, catRes, fbRes] = await Promise.all([
    fetchDashboardStats(),
    apiRequest<LaravelPaginatedResponse<ApiDepartment>>('/departments', {
      query: { per_page: 100 },
    }),
    apiRequest<LaravelPaginatedResponse<ApiAnnouncement>>('/announcements', {
      query: { per_page: 50 },
    }),
    apiRequest<LaravelPaginatedResponse<ApiDocument>>('/documents', {
      query: { per_page: 50 },
    }),
    apiRequest<LaravelPaginatedResponse<ApiDocumentCategory>>(
      '/document-categories',
      { query: { per_page: 100 } }
    ),
    apiRequest<LaravelPaginatedResponse<ApiFeedback>>('/feedback', {
      query: { per_page: 50 },
    }),
  ]);

  return {
    stats,
    departments: deptRes.data.map(mapDepartmentWithCount),
    announcements: annRes.data.map(mapAnnouncement),
    documents: docRes.data.map(mapDocument),
    categories: catRes.data.map(mapDocumentCategory),
    feedback: fbRes.data.map(mapFeedback),
  };
}

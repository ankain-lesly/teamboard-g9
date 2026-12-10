import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  ApiResponse,
  CreateDocumentCategoryPayload,
  DocumentCategory,
  DocumentCategoryWithCount,
  DocumentQueryParams,
  DocumentWithRelations,
  PaginatedResponse,
  UploadDocumentPayload,
} from '@/lib/types';
import { useSessionStore } from '@/src/stores/useSessionStore';
import {
  mockDocumentCategories,
  mockDocuments,
  simulateLatency,
} from './mockDb';
import { OVERVIEW_QUERY_KEYS, WORKSPACE_COUNTS_QUERY_KEY } from './overview';

export const DOCUMENTS_QUERY_KEY = ['documents'] as const;
export const DOCUMENT_CATEGORIES_QUERY_KEY = ['document-categories'] as const;
const DEFAULT_PAGE_SIZE = 6;

export function useDocumentCategoriesQuery() {
  return useQuery({
    queryKey: DOCUMENT_CATEGORIES_QUERY_KEY,
    queryFn: async () => {
      const enriched: DocumentCategoryWithCount[] = mockDocumentCategories.map(
        (cat) => ({
          ...cat,
          documentCount: mockDocuments.filter((d) => d.categoryId === cat.id)
            .length,
        })
      );
      return simulateLatency<ApiResponse<DocumentCategoryWithCount[]>>(
        { data: enriched },
        160
      );
    },
  });
}

export function useInfiniteDocumentsQuery(
  params: Omit<DocumentQueryParams, 'page' | 'perPage'>
) {
  return useInfiniteQuery({
    queryKey: [...DOCUMENTS_QUERY_KEY, params],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const q = (params.search ?? '').trim().toLowerCase();

      const filtered = mockDocuments
        .filter((doc) => {
          if (
            params.categoryId &&
            params.categoryId !== 'all' &&
            doc.categoryId !== params.categoryId
          ) {
            return false;
          }
          if (params.mimeType && params.mimeType !== 'all') {
            if (params.mimeType === 'pdf' && !doc.mimeType.includes('pdf')) {
              return false;
            }
            if (
              params.mimeType === 'sheet' &&
              !doc.mimeType.includes('spreadsheet')
            ) {
              return false;
            }
            if (
              params.mimeType === 'doc' &&
              !doc.mimeType.includes('wordprocessing')
            ) {
              return false;
            }
          }
          if (q) {
            const match =
              doc.title.toLowerCase().includes(q) ||
              doc.fileName.toLowerCase().includes(q) ||
              doc.category.name.toLowerCase().includes(q);
            if (!match) return false;
          }
          return true;
        })
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

      const pageSize = DEFAULT_PAGE_SIZE;
      const start = (pageParam - 1) * pageSize;
      const slice = filtered.slice(start, start + pageSize);
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));

      return simulateLatency<PaginatedResponse<DocumentWithRelations>>(
        {
          data: slice,
          meta: {
            page: pageParam,
            perPage: pageSize,
            total,
            totalPages,
          },
        },
        240
      );
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages
        ? lastPage.meta.page + 1
        : undefined,
  });
}

export function useUploadDocumentMutation() {
  const queryClient = useQueryClient();
  const currentUser = useSessionStore((s) => s.currentUser);

  return useMutation({
    mutationFn: async (payload: UploadDocumentPayload) => {
      const now = new Date().toISOString();
      const category =
        mockDocumentCategories.find((c) => c.id === payload.categoryId) ??
        mockDocumentCategories[0];

      const created: DocumentWithRelations = {
        id: `doc-${Date.now()}`,
        title: payload.title.trim(),
        fileName: payload.fileName.trim(),
        fileUrl: payload.fileUrl ?? `#download-${Date.now()}`,
        mimeType: payload.mimeType,
        fileSize: payload.fileSize,
        createdAt: now,
        updatedAt: now,
        categoryId: category.id,
        category,
        uploadedById: currentUser.id,
        uploadedBy: {
          id: currentUser.id,
          email: currentUser.email,
          role: currentUser.role,
          profile: currentUser.profile
            ? {
                id: currentUser.profile.id,
                firstName: currentUser.profile.firstName,
                lastName: currentUser.profile.lastName,
                jobTitle: currentUser.profile.jobTitle,
                avatarUrl: currentUser.profile.avatarUrl,
              }
            : null,
        },
      };

      mockDocuments.unshift(created);
      return simulateLatency<ApiResponse<DocumentWithRelations>>(
        { data: created, message: 'Document uploaded' },
        240
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DOCUMENTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: DOCUMENT_CATEGORIES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: WORKSPACE_COUNTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.activity });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.calendarRoot });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.notices });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.digest });
      queryClient.invalidateQueries({ queryKey: ['search'] });
    },
  });
}

export function useDeleteDocumentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const idx = mockDocuments.findIndex((d) => d.id === id);
      if (idx !== -1) {
        mockDocuments.splice(idx, 1);
      }
      return simulateLatency<ApiResponse<{ id: string }>>(
        { data: { id }, message: 'Document removed' },
        200
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DOCUMENTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: DOCUMENT_CATEGORIES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: WORKSPACE_COUNTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.activity });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.calendarRoot });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.notices });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.digest });
      queryClient.invalidateQueries({ queryKey: ['search'] });
    },
  });
}

export function useCreateDocumentCategoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateDocumentCategoryPayload) => {
      const created: DocumentCategory = {
        id: `cat-${Date.now()}`,
        name: payload.name.trim(),
        createdAt: new Date().toISOString(),
      };
      mockDocumentCategories.push(created);
      return simulateLatency<ApiResponse<DocumentCategory>>(
        { data: created, message: 'Category created' },
        200
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DOCUMENT_CATEGORIES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.activity });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.notices });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.digest });
      queryClient.invalidateQueries({ queryKey: ['search'] });
    },
  });
}

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { deleteBlobFile, uploadFileToVercelBlob } from '@/lib/blob';
import {
  ApiResponse,
  CreateDocumentCategoryPayload,
  DocumentCategory,
  DocumentCategoryWithCount,
  DocumentQueryParams,
  DocumentWithRelations,
  PaginatedResponse,
  Role,
  UploadDocumentPayload,
} from '@/lib/types';
import { useSessionStore } from '@/src/stores/useSessionStore';
import {
  mockDocumentCategories,
  mockDocuments,
  simulateLatency,
} from './mockDb';
import { OVERVIEW_QUERY_KEYS, WORKSPACE_COUNTS_QUERY_KEY } from './overview/keys';

export const DOCUMENTS_QUERY_KEY = ['documents'] as const;
export const DOCUMENT_CATEGORIES_QUERY_KEY = ['document-categories'] as const;
const DEFAULT_PAGE_SIZE = 6;

export { uploadFileToVercelBlob };

export function getWorkspaceDocumentsSnapshot(): DocumentWithRelations[] {
  return [...mockDocuments].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getWorkspaceCategoriesSnapshot(): DocumentCategory[] {
  return [...mockDocumentCategories];
}

export function useDocumentCategoriesQuery() {
  return useQuery({
    queryKey: DOCUMENT_CATEGORIES_QUERY_KEY,
    queryFn: async () => {
      const categories = getWorkspaceCategoriesSnapshot();
      const allDocs = getWorkspaceDocumentsSnapshot();
      const enriched: DocumentCategoryWithCount[] = categories.map((cat) => ({
        ...cat,
        documentCount: allDocs.filter((d) => d.categoryId === cat.id).length,
      }));
      return simulateLatency(
        { data: enriched } satisfies ApiResponse<DocumentCategoryWithCount[]>,
        80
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
      const allDocs = getWorkspaceDocumentsSnapshot();

      const filtered = allDocs.filter((docItem) => {
        if (
          params.categoryId &&
          params.categoryId !== 'all' &&
          docItem.categoryId !== params.categoryId
        ) {
          return false;
        }
        if (params.mimeType && params.mimeType !== 'all') {
          if (params.mimeType === 'pdf' && !docItem.mimeType.includes('pdf')) {
            return false;
          }
          if (
            params.mimeType === 'sheet' &&
            !docItem.mimeType.includes('spreadsheet') &&
            !docItem.mimeType.includes('csv')
          ) {
            return false;
          }
          if (
            params.mimeType === 'doc' &&
            !docItem.mimeType.includes('wordprocessing') &&
            !docItem.mimeType.includes('msword') &&
            !docItem.mimeType.includes('text/plain')
          ) {
            return false;
          }
          if (
            params.mimeType === 'image' &&
            !docItem.mimeType.startsWith('image/')
          ) {
            return false;
          }
        }
        if (q) {
          const match =
            docItem.title.toLowerCase().includes(q) ||
            docItem.fileName.toLowerCase().includes(q) ||
            docItem.category.name.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      });

      const pageSize = DEFAULT_PAGE_SIZE;
      const start = (pageParam - 1) * pageSize;
      const slice = filtered.slice(start, start + pageSize);
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));

      const response: PaginatedResponse<DocumentWithRelations> = {
        data: slice,
        meta: {
          page: pageParam,
          perPage: pageSize,
          total,
          totalPages,
        },
      };

      return simulateLatency(response, 120);
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages
        ? lastPage.meta.page + 1
        : undefined,
  });
}

export function useUploadDocumentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UploadDocumentPayload) => {
      const currentUser = useSessionStore.getState().currentUser;
      const now = new Date().toISOString();
      const docId = payload.id ?? `doc-${Date.now()}`;
      const categories = getWorkspaceCategoriesSnapshot();
      const category =
        categories.find((c) => c.id === payload.categoryId) ?? categories[0];

      if (!payload.fileUrl) {
        throw new Error('File URL is required.');
      }

      const displayName =
        currentUser.profile
          ? `${currentUser.profile.firstName} ${currentUser.profile.lastName}`.trim()
          : currentUser.email || 'TeamBoard Member';
      const uploadedByRole = currentUser.role;

      const created: DocumentWithRelations = {
        id: docId,
        title: payload.title.trim(),
        fileName: payload.fileName.trim(),
        fileUrl: payload.fileUrl,
        storagePath: payload.storagePath ?? null,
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
          role: uploadedByRole,
          profile: {
            id: `emp-${currentUser.id}`,
            firstName: displayName.split(/\s+/)[0] || displayName,
            lastName: displayName.split(/\s+/).slice(1).join(' '),
            jobTitle: uploadedByRole === Role.ADMIN ? 'Administrator' : 'Team Member',
            avatarUrl: currentUser.profile?.avatarUrl ?? null,
          },
        },
      };

      mockDocuments.unshift(created);

      return {
        data: created,
        message: 'Document saved to workspace',
      } satisfies ApiResponse<DocumentWithRelations>;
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

export interface DeleteDocumentInput {
  id: string;
  storagePath?: string | null;
  fileUrl?: string | null;
}

export function useDeleteDocumentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: DeleteDocumentInput | string) => {
      const id = typeof input === 'string' ? input : input.id;
      const existing = mockDocuments.find((d) => d.id === id);
      const fileUrl =
        (typeof input === 'string' ? undefined : input.fileUrl) ??
        existing?.fileUrl;

      await deleteBlobFile(fileUrl);

      const idx = mockDocuments.findIndex((d) => d.id === id);
      if (idx !== -1) {
        mockDocuments.splice(idx, 1);
      }

      return simulateLatency<ApiResponse<{ id: string }>>(
        { data: { id }, message: 'Document removed' },
        120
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
      const name = payload.name.trim().slice(0, 80);
      const id = `cat-${Date.now()}`;
      const now = new Date().toISOString();

      const created: DocumentCategory = { id, name, createdAt: now };
      mockDocumentCategories.push(created);

      return {
        data: created,
        message: 'Category created',
      } satisfies ApiResponse<DocumentCategory>;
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

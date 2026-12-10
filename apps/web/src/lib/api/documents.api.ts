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
  UploadDocumentPayload,
} from '@/lib/types';
import { apiRequest } from './client';
import {
  ApiDocument,
  ApiDocumentCategory,
  LaravelPaginatedResponse,
  mapDocument,
  mapDocumentCategory,
  mapDocumentCategoryWithCount,
  mapPaginationMeta,
} from './mappers';
import { OVERVIEW_QUERY_KEYS, WORKSPACE_COUNTS_QUERY_KEY } from './overview/keys';

export const DOCUMENTS_QUERY_KEY = ['documents'] as const;
export const DOCUMENT_CATEGORIES_QUERY_KEY = ['document-categories'] as const;
const DEFAULT_PAGE_SIZE = 6;

export { uploadFileToVercelBlob };

export function useDocumentCategoriesQuery() {
  return useQuery({
    queryKey: DOCUMENT_CATEGORIES_QUERY_KEY,
    queryFn: async (): Promise<ApiResponse<DocumentCategoryWithCount[]>> => {
      const response = await apiRequest<
        LaravelPaginatedResponse<ApiDocumentCategory>
      >('/document-categories', {
        query: { per_page: 100 },
      });

      return {
        data: response.data.map(mapDocumentCategoryWithCount),
      };
    },
  });
}

export function useInfiniteDocumentsQuery(
  params: Omit<DocumentQueryParams, 'page' | 'perPage'>
) {
  return useInfiniteQuery({
    queryKey: [...DOCUMENTS_QUERY_KEY, params],
    initialPageParam: 1,
    queryFn: async ({
      pageParam,
    }): Promise<PaginatedResponse<DocumentWithRelations>> => {
      const response = await apiRequest<LaravelPaginatedResponse<ApiDocument>>(
        '/documents',
        {
          query: {
            page: pageParam,
            per_page: DEFAULT_PAGE_SIZE,
            search: params.search?.trim() || undefined,
            category_id:
              params.categoryId && params.categoryId !== 'all'
                ? params.categoryId
                : undefined,
            mime_type:
              params.mimeType && params.mimeType !== 'all'
                ? params.mimeType
                : undefined,
          },
        }
      );

      return {
        data: response.data.map(mapDocument),
        meta: mapPaginationMeta(response.meta),
      };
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
    mutationFn: async (
      payload: UploadDocumentPayload
    ): Promise<ApiResponse<DocumentWithRelations>> => {
      if (!payload.fileUrl) {
        throw new Error('File URL is required.');
      }

      const response = await apiRequest<{ data: ApiDocument }>('/documents', {
        method: 'POST',
        body: {
          title: payload.title.trim(),
          file_name: payload.fileName.trim(),
          file_url: payload.fileUrl,
          mime_type: payload.mimeType,
          file_size: payload.fileSize,
          category_id: payload.categoryId,
        },
      });

      return {
        data: mapDocument(response.data),
        message: 'Document saved to workspace',
      };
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
    mutationFn: async (
      input: DeleteDocumentInput | string
    ): Promise<ApiResponse<{ id: string }>> => {
      const id = typeof input === 'string' ? input : input.id;
      const fileUrl = typeof input === 'string' ? undefined : input.fileUrl;

      await apiRequest(`/documents/${id}`, {
        method: 'DELETE',
      });

      await deleteBlobFile(fileUrl);

      return {
        data: { id },
        message: 'Document removed',
      };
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
    mutationFn: async (
      payload: CreateDocumentCategoryPayload
    ): Promise<ApiResponse<DocumentCategory>> => {
      const response = await apiRequest<{ data: ApiDocumentCategory }>(
        '/document-categories',
        {
          method: 'POST',
          body: {
            name: payload.name.trim(),
          },
        }
      );

      return {
        data: mapDocumentCategory(response.data),
        message: 'Category created',
      };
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

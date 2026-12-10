import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import {
  AnnouncementQueryParams,
  AnnouncementWithRelations,
  ApiResponse,
  CreateAnnouncementPayload,
  PaginatedResponse,
  Role,
} from '@/lib/types';
import { useSessionStore } from '@/stores/useSessionStore';
import { apiRequest } from './client';
import {
  ApiAnnouncement,
  LaravelPaginatedResponse,
  mapAnnouncement,
  mapPaginationMeta,
} from './mappers';
import { OVERVIEW_QUERY_KEYS, WORKSPACE_COUNTS_QUERY_KEY } from './overview';

export const ANNOUNCEMENTS_QUERY_KEY = ['announcements'] as const;
const DEFAULT_PAGE_SIZE = 4;

export function useInfiniteAnnouncementsQuery(
  params: Omit<AnnouncementQueryParams, 'page' | 'perPage'>
) {
  return useInfiniteQuery({
    queryKey: [...ANNOUNCEMENTS_QUERY_KEY, params],
    initialPageParam: 1,
    queryFn: async ({
      pageParam,
    }): Promise<PaginatedResponse<AnnouncementWithRelations>> => {
      const response = await apiRequest<
        LaravelPaginatedResponse<ApiAnnouncement>
      >('/announcements', {
        query: {
          page: pageParam,
          per_page: DEFAULT_PAGE_SIZE,
          search: params.search?.trim() || undefined,
          department_id:
            params.departmentId && params.departmentId !== 'all'
              ? params.departmentId
              : undefined,
          pinned_only: params.pinnedOnly ? 'true' : undefined,
        },
      });

      return {
        data: response.data.map(mapAnnouncement),
        meta: mapPaginationMeta(response.meta),
      };
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages
        ? lastPage.meta.page + 1
        : undefined,
  });
}

export function useCreateAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      payload: CreateAnnouncementPayload
    ): Promise<ApiResponse<AnnouncementWithRelations>> => {
      const response = await apiRequest<{ data: ApiAnnouncement }>(
        '/announcements',
        {
          method: 'POST',
          body: {
            title: payload.title.trim(),
            content: payload.content.trim(),
            department_id: payload.departmentId ?? null,
          },
        }
      );

      let announcement = mapAnnouncement(response.data);

      // Pinning is strictly enforced via PATCH /announcements/{id}/pin for Admins
      const isAdmin = useSessionStore.getState().currentUser.role === Role.ADMIN;
      if (payload.isPinned && isAdmin) {
        const pinnedResponse = await apiRequest<{ data: ApiAnnouncement }>(
          `/announcements/${announcement.id}/pin`,
          {
            method: 'PATCH',
            body: { is_pinned: true },
          }
        );
        announcement = mapAnnouncement(pinnedResponse.data);
      }

      return {
        data: announcement,
        message: 'Announcement published',
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ANNOUNCEMENTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      queryClient.invalidateQueries({ queryKey: WORKSPACE_COUNTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.notices });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.activity });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.calendarRoot });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.digest });
      queryClient.invalidateQueries({ queryKey: ['search'] });
    },
  });
}

export interface TogglePinAnnouncementInput {
  id: string;
  isPinned: boolean;
}

export function useTogglePinAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      isPinned,
    }: TogglePinAnnouncementInput): Promise<
      ApiResponse<AnnouncementWithRelations>
    > => {
      const response = await apiRequest<{ data: ApiAnnouncement }>(
        `/announcements/${id}/pin`,
        {
          method: 'PATCH',
          body: { is_pinned: isPinned },
        }
      );

      return {
        data: mapAnnouncement(response.data),
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ANNOUNCEMENTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.notices });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.activity });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.calendarRoot });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.digest });
      queryClient.invalidateQueries({ queryKey: ['search'] });
    },
  });
}

export function useDeleteAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<ApiResponse<{ id: string }>> => {
      await apiRequest(`/announcements/${id}`, {
        method: 'DELETE',
      });

      return {
        data: { id },
        message: 'Announcement deleted',
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ANNOUNCEMENTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      queryClient.invalidateQueries({ queryKey: WORKSPACE_COUNTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.notices });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.activity });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.calendarRoot });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.digest });
      queryClient.invalidateQueries({ queryKey: ['search'] });
    },
  });
}

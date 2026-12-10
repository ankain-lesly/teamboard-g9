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
} from '@/lib/types';
import { useSessionStore } from '@/src/stores/useSessionStore';
import { mockAnnouncements, mockDepartments, simulateLatency } from './mockDb';
import { OVERVIEW_QUERY_KEYS, WORKSPACE_COUNTS_QUERY_KEY } from './overview';

export const ANNOUNCEMENTS_QUERY_KEY = ['announcements'] as const;
const DEFAULT_PAGE_SIZE = 4;

export function useInfiniteAnnouncementsQuery(
  params: Omit<AnnouncementQueryParams, 'page' | 'perPage'>
) {
  return useInfiniteQuery({
    queryKey: [...ANNOUNCEMENTS_QUERY_KEY, params],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const q = (params.search ?? '').trim().toLowerCase();

      const filtered = mockAnnouncements
        .filter((ann) => {
          if (params.pinnedOnly && !ann.isPinned) return false;
          if (params.departmentId === 'company-wide' && ann.departmentId !== null) {
            return false;
          }
          if (
            params.departmentId &&
            params.departmentId !== 'all' &&
            params.departmentId !== 'company-wide' &&
            ann.departmentId !== params.departmentId
          ) {
            return false;
          }
          if (q) {
            const authorName = ann.author.profile
              ? `${ann.author.profile.firstName} ${ann.author.profile.lastName}`.toLowerCase()
              : ann.author.email.toLowerCase();
            const match =
              ann.title.toLowerCase().includes(q) ||
              ann.content.toLowerCase().includes(q) ||
              authorName.includes(q);
            if (!match) return false;
          }
          return true;
        })
        .sort((a, b) => {
          if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });

      const pageSize = DEFAULT_PAGE_SIZE;
      const start = (pageParam - 1) * pageSize;
      const slice = filtered.slice(start, start + pageSize);
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));

      return simulateLatency<PaginatedResponse<AnnouncementWithRelations>>(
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

export function useCreateAnnouncementMutation() {
  const queryClient = useQueryClient();
  const currentUser = useSessionStore((s) => s.currentUser);

  return useMutation({
    mutationFn: async (payload: CreateAnnouncementPayload) => {
      const now = new Date().toISOString();
      const dept = payload.departmentId
        ? mockDepartments.find((d) => d.id === payload.departmentId) ?? null
        : null;

      const created: AnnouncementWithRelations = {
        id: `ann-${Date.now()}`,
        title: payload.title.trim(),
        content: payload.content.trim(),
        isPinned: Boolean(payload.isPinned),
        createdAt: now,
        updatedAt: now,
        authorId: currentUser.id,
        departmentId: dept?.id ?? null,
        department: dept,
        author: {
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

      mockAnnouncements.unshift(created);
      return simulateLatency<ApiResponse<AnnouncementWithRelations>>(
        { data: created, message: 'Announcement published' },
        240
      );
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

export function useTogglePinAnnouncementMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const idx = mockAnnouncements.findIndex((a) => a.id === id);
      if (idx === -1) throw new Error('Announcement not found');

      const existing = mockAnnouncements[idx];
      const updated: AnnouncementWithRelations = {
        ...existing,
        isPinned: !existing.isPinned,
        updatedAt: new Date().toISOString(),
      };
      mockAnnouncements[idx] = updated;
      return simulateLatency<ApiResponse<AnnouncementWithRelations>>(
        { data: updated },
        180
      );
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
    mutationFn: async (id: string) => {
      const idx = mockAnnouncements.findIndex((a) => a.id === id);
      if (idx !== -1) {
        mockAnnouncements.splice(idx, 1);
      }
      return simulateLatency<ApiResponse<{ id: string }>>(
        { data: { id }, message: 'Announcement deleted' },
        200
      );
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

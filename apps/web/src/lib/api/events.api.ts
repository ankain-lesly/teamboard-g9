import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ApiResponse,
  CompanyEvent,
  CreateEventPayload,
  EventQueryParams,
  EventRsvpInput,
  PaginatedResponse,
} from '@/lib/types';
import { apiRequest } from './client';
import {
  ApiEvent,
  LaravelPaginatedResponse,
  mapEvent,
  mapPaginationMeta,
} from './mappers';

export const EVENTS_QUERY_KEY = ['events'] as const;
const DEFAULT_PAGE_SIZE = 100;

export function useEventsQuery(params: EventQueryParams = {}) {
  return useQuery({
    queryKey: [...EVENTS_QUERY_KEY, params],
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<PaginatedResponse<CompanyEvent>> => {
      const response = await apiRequest<LaravelPaginatedResponse<ApiEvent>>(
        '/events',
        {
          query: {
            filter: params.filter ?? 'upcoming',
            department_id:
              params.departmentId && params.departmentId !== 'all'
                ? params.departmentId
                : undefined,
            search: params.search?.trim() || undefined,
            page: params.page ?? 1,
            per_page: params.perPage ?? DEFAULT_PAGE_SIZE,
          },
        }
      );

      return {
        data: response.data.map(mapEvent),
        meta: mapPaginationMeta(response.meta),
      };
    },
  });
}

export function useCreateEventMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      payload: CreateEventPayload
    ): Promise<ApiResponse<CompanyEvent>> => {
      const response = await apiRequest<{ data: ApiEvent }>('/events', {
        method: 'POST',
        body: {
          title: payload.title.trim(),
          description: payload.description?.trim() || null,
          location: payload.location?.trim() || null,
          starts_at: payload.startsAt,
          ends_at: payload.endsAt || null,
          department_id: payload.departmentId || null,
        },
      });

      return {
        data: mapEvent(response.data),
        message: 'Event created',
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EVENTS_QUERY_KEY });
    },
  });
}

export function useDeleteEventMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<ApiResponse<{ id: string }>> => {
      await apiRequest(`/events/${id}`, { method: 'DELETE' });
      return { data: { id }, message: 'Event deleted' };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EVENTS_QUERY_KEY });
    },
  });
}

export function useToggleEventRsvpMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      status,
    }: EventRsvpInput): Promise<ApiResponse<CompanyEvent>> => {
      const response = await apiRequest<{ data: ApiEvent }>(
        `/events/${id}/rsvp`,
        {
          method: 'POST',
          body: { status },
        }
      );

      return { data: mapEvent(response.data) };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EVENTS_QUERY_KEY });
    },
  });
}

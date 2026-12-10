import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiResponse, FeedbackEntry, FeedbackPayload } from '@/lib/types';
import { apiRequest } from './client';
import { ApiFeedback, LaravelPaginatedResponse, mapFeedback } from './mappers';
import { OVERVIEW_QUERY_KEYS, WORKSPACE_COUNTS_QUERY_KEY } from './overview';

export const FEEDBACK_QUERY_KEY = ['feedback'] as const;

export function useFeedbackListQuery() {
  return useQuery({
    queryKey: FEEDBACK_QUERY_KEY,
    queryFn: async (): Promise<ApiResponse<FeedbackEntry[]>> => {
      const response = await apiRequest<LaravelPaginatedResponse<ApiFeedback>>(
        '/feedback',
        { query: { per_page: 50 } }
      );

      return {
        data: response.data.map(mapFeedback),
      };
    },
  });
}

export function useSubmitFeedbackMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      payload: FeedbackPayload
    ): Promise<ApiResponse<FeedbackEntry>> => {
      const response = await apiRequest<{ data: ApiFeedback }>('/feedback', {
        method: 'POST',
        body: {
          category: payload.category,
          subject: payload.subject.trim(),
          message: payload.message.trim(),
        },
      });

      return {
        data: mapFeedback(response.data),
        message: 'Feedback received',
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FEEDBACK_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: WORKSPACE_COUNTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.activity });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.calendarRoot });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.digest });
    },
  });
}

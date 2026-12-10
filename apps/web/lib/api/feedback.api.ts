import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiResponse, FeedbackEntry, FeedbackPayload } from '@/lib/types';
import { useSessionStore } from '@/src/stores/useSessionStore';
import { mockFeedbackEntries, simulateLatency } from './mockDb';
import { OVERVIEW_QUERY_KEYS, WORKSPACE_COUNTS_QUERY_KEY } from './overview';

export const FEEDBACK_QUERY_KEY = ['feedback'] as const;

export function useFeedbackListQuery() {
  return useQuery({
    queryKey: FEEDBACK_QUERY_KEY,
    queryFn: () =>
      simulateLatency<ApiResponse<FeedbackEntry[]>>(
        {
          data: [...mockFeedbackEntries].sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          ),
        },
        180
      ),
  });
}

export function useSubmitFeedbackMutation() {
  const queryClient = useQueryClient();
  const currentUser = useSessionStore((s) => s.currentUser);

  return useMutation({
    mutationFn: async (payload: FeedbackPayload) => {
      const created: FeedbackEntry = {
        id: `fb-${Date.now()}`,
        category: payload.category,
        subject: payload.subject.trim(),
        message: payload.message.trim(),
        submittedById: currentUser.id,
        createdAt: new Date().toISOString(),
      };
      mockFeedbackEntries.unshift(created);
      return simulateLatency<ApiResponse<FeedbackEntry>>(
        { data: created, message: 'Feedback received' },
        240
      );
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

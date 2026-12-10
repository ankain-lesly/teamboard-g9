import { useQuery } from '@tanstack/react-query';
import {
  ApiResponse,
  OverviewCalendarEvent,
  OverviewCalendarMonthPayload,
} from '@/lib/types';
import {
  buildCalendarEventsFromData,
  buildCalendarMonthMeta,
} from './helpers';
import {
  OVERVIEW_QUERY_KEYS,
  OVERVIEW_STATS_CACHE_OPTIONS,
} from './keys';
import { fetchLiveOverviewSnapshot } from './liveData';

export async function buildOverviewCalendarMonth(
  monthKey: string
): Promise<OverviewCalendarMonthPayload> {
  const month = buildCalendarMonthMeta(monthKey);
  const prefix = `${month.key}-`;
  const { announcements, documents, feedback } =
    await fetchLiveOverviewSnapshot();

  const eventsByDate: Record<string, OverviewCalendarEvent[]> = {};

  for (const event of buildCalendarEventsFromData({
    announcements,
    documents,
    feedback,
  })) {
    if (!event.dateKey.startsWith(prefix)) continue;
    if (!eventsByDate[event.dateKey]) {
      eventsByDate[event.dateKey] = [];
    }
    eventsByDate[event.dateKey].push(event);
  }

  Object.values(eventsByDate).forEach((list) =>
    list.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
  );

  return {
    month,
    eventsByDate,
  };
}

export function useOverviewCalendarQuery(monthKey: string) {
  return useQuery({
    queryKey: OVERVIEW_QUERY_KEYS.calendarMonth(monthKey),
    queryFn: async (): Promise<ApiResponse<OverviewCalendarMonthPayload>> => ({
      data: await buildOverviewCalendarMonth(monthKey),
    }),
    ...OVERVIEW_STATS_CACHE_OPTIONS,
  });
}

import { useQuery } from '@tanstack/react-query';
import {
  ApiResponse,
  OverviewCalendarEvent,
  OverviewCalendarMonthPayload,
} from '@/lib/types';
import { simulateLatency } from '../mockDb';
import {
  buildCalendarMonthMeta,
  collectAllCalendarEvents,
} from './helpers';
import {
  OVERVIEW_QUERY_KEYS,
  OVERVIEW_STATS_CACHE_OPTIONS,
} from './keys';

export function buildOverviewCalendarMonth(
  monthKey: string
): OverviewCalendarMonthPayload {
  const month = buildCalendarMonthMeta(monthKey);
  const prefix = `${month.key}-`;
  const eventsByDate: Record<string, OverviewCalendarEvent[]> = {};

  for (const event of collectAllCalendarEvents()) {
    if (!event.dateKey.startsWith(prefix)) continue;
    if (!eventsByDate[event.dateKey]) {
      eventsByDate[event.dateKey] = [];
    }
    eventsByDate[event.dateKey].push(event);
  }

  Object.values(eventsByDate).forEach((list) =>
    list.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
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
    queryFn: () =>
      simulateLatency<ApiResponse<OverviewCalendarMonthPayload>>(
        { data: buildOverviewCalendarMonth(monthKey) },
        180
      ),
    ...OVERVIEW_STATS_CACHE_OPTIONS,
  });
}

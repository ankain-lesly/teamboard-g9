import React, { useMemo, useState } from 'react';
import {
  buildCalendarMonthMeta,
  useOverviewActivityQuery,
  useOverviewCalendarQuery,
  useOverviewDigestQuery,
  useOverviewHeadcountQuery,
  useOverviewNoticesQuery,
} from '@/lib/api/overview';
import { HeadcountDonutMode, OverviewChartMode } from '@/lib/types';
import { HeadcountDonutCard } from '../components/HeadcountDonutCard';
import {
  PulseCalendarCard,
  toCalendarDateKey,
} from '../components/PulseCalendarCard';
import { RecentNoticesCard } from '../components/RecentNoticesCard';
import { TeamAssistantCard } from '../components/TeamAssistantCard';
import { UpcomingEventsCard } from '../components/UpcomingEventsCard';
import { WorkspaceActivityCard } from '../components/WorkspaceActivityCard';
import { useThemeStore } from '../stores/useThemeStore';

export function OverviewPage() {
  const theme = useThemeStore((s) => s.theme);

  const [chartMode, setChartMode] = useState<OverviewChartMode>('Activity');
  const [donutMode, setDonutMode] =
    useState<HeadcountDonutMode>('By Department');
  const [monthKey, setMonthKey] = useState('2026-12');
  const [selectedDay, setSelectedDay] = useState(6);

  const activityQuery = useOverviewActivityQuery();
  const calendarQuery = useOverviewCalendarQuery(monthKey);
  const digestQuery = useOverviewDigestQuery();
  const headcountQuery = useOverviewHeadcountQuery();
  const noticesQuery = useOverviewNoticesQuery();

  const activeMonth = useMemo(
    () => calendarQuery.data?.data.month ?? buildCalendarMonthMeta(monthKey),
    [calendarQuery.data, monthKey]
  );

  const selectedDateKey = toCalendarDateKey(activeMonth.key, selectedDay);

  const selectedDayEvents = useMemo(
    () => calendarQuery.data?.data.eventsByDate[selectedDateKey] ?? [],
    [calendarQuery.data, selectedDateKey]
  );

  const selectedDateLabel = `${activeMonth.label.split(' ')[0]} ${selectedDay}, ${
    activeMonth.label.split(' ')[1] ?? ''
  }`;

  return (
    <div
      aria-label="TeamBoard Overview Workspace"
      className="flex flex-1 flex-col gap-4 p-4 sm:p-6 lg:p-7"
    >
      {/* Top Bento Row: Workspace Activity (2/3) + Pulse Calendar (1/3) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 flex flex-col [&>section]:flex-1">
          <WorkspaceActivityCard
            mode={chartMode}
            onModeChange={setChartMode}
            seriesByMode={activityQuery.data?.data.seriesByMode}
            isLoading={activityQuery.isLoading}
            isError={activityQuery.isError}
            onRetry={() => activityQuery.refetch()}
          />
        </div>

        <div className="lg:col-span-4 flex flex-col [&>section]:flex-1">
          <PulseCalendarCard
            monthKey={monthKey}
            onMonthKeyChange={setMonthKey}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            calendarData={calendarQuery.data?.data}
            isLoading={calendarQuery.isLoading}
            isError={calendarQuery.isError}
            onRetry={() => calendarQuery.refetch()}
          />
        </div>
      </div>

      {/* Bottom Bento Row: TeamBoard Q&A + Headcount Donut + Recent Notices */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12 items-stretch">
        <div className="xl:col-span-3 flex flex-col [&>section]:flex-1">
          <TeamAssistantCard
            digest={digestQuery.data?.data.digest}
            selectedDateKey={selectedDateKey}
            selectedDateLabel={selectedDateLabel}
            selectedDayEvents={selectedDayEvents}
            isLoading={digestQuery.isLoading}
            isError={digestQuery.isError}
            onRetry={() => digestQuery.refetch()}
          />
        </div>

        <div className="xl:col-span-3 flex flex-col [&>section]:flex-1">
          <HeadcountDonutCard
            mode={donutMode}
            onModeChange={setDonutMode}
            donutByMode={headcountQuery.data?.data.donutByMode}
            theme={theme}
            isLoading={headcountQuery.isLoading}
            isError={headcountQuery.isError}
            onRetry={() => headcountQuery.refetch()}
          />
        </div>

        <div className="md:col-span-2 xl:col-span-3 flex flex-col [&>section]:flex-1">
          <RecentNoticesCard
            notices={noticesQuery.data?.data.recentNotices}
            workspaceScore={noticesQuery.data?.data.workspaceScore}
            isLoading={noticesQuery.isLoading}
            isError={noticesQuery.isError}
            onRetry={() => noticesQuery.refetch()}
          />
        </div>

        <div className="md:col-span-2 xl:col-span-3 flex flex-col [&>section]:flex-1">
          <UpcomingEventsCard />
        </div>
      </div>
    </div>
  );
}

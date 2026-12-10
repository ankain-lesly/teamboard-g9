import React, { useMemo, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useOverviewAnalyticsQuery } from '@/lib/api/overview.api';
import { HeadcountDonutMode, OverviewChartMode } from '@/lib/types';
import { HeadcountDonutCard } from '../components/HeadcountDonutCard';
import {
  PulseCalendarCard,
  toCalendarDateKey,
} from '../components/PulseCalendarCard';
import { RecentNoticesCard } from '../components/RecentNoticesCard';
import { TeamAssistantCard } from '../components/TeamAssistantCard';
import { WorkspaceActivityCard } from '../components/WorkspaceActivityCard';
import { useThemeStore } from '../stores/useThemeStore';

export function OverviewPage() {
  const theme = useThemeStore((s) => s.theme);
  const { data: overviewResponse, isLoading } = useOverviewAnalyticsQuery();
  const analytics = overviewResponse?.data;

  const [chartMode, setChartMode] = useState<OverviewChartMode>('Activity');
  const [donutMode, setDonutMode] =
    useState<HeadcountDonutMode>('By Department');
  const [monthIndex, setMonthIndex] = useState(1); // December 2026
  const [selectedDay, setSelectedDay] = useState(6);

  const activeMonth = useMemo(() => {
    if (!analytics) return null;
    return (
      analytics.calendarMonths[monthIndex] ??
      analytics.calendarMonths[1] ??
      analytics.calendarMonths[0]
    );
  }, [analytics, monthIndex]);

  const selectedDateKey = activeMonth
    ? toCalendarDateKey(activeMonth.key, selectedDay)
    : '2026-12-06';

  const selectedDayEvents = useMemo(() => {
    if (!analytics) return [];
    return analytics.eventsByDate[selectedDateKey] ?? [];
  }, [analytics, selectedDateKey]);

  const selectedDateLabel = activeMonth
    ? `${activeMonth.label.split(' ')[0]} ${selectedDay}, ${
        activeMonth.label.split(' ')[1] ?? ''
      }`
    : 'Dec 6, 2026';

  if (isLoading || !analytics) {
    return (
      <div
        aria-label="Loading Overview Workspace"
        className="flex flex-1 flex-col gap-4 p-4 sm:p-6 lg:p-7"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8 rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-6 space-y-4">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-[210px] w-full rounded-2xl" />
          </div>
          <div className="lg:col-span-4 rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 space-y-4">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-[220px] w-full rounded-2xl" />
            <Skeleton className="h-16 w-full rounded-2xl" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="xl:col-span-4 rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 space-y-4"
            >
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-44 w-full rounded-2xl" />
            </div>
          ))}
        </div>
      </div>
    );
  }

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
            seriesByMode={analytics.seriesByMode}
          />
        </div>

        <div className="lg:col-span-4 flex flex-col [&>section]:flex-1">
          <PulseCalendarCard
            months={analytics.calendarMonths}
            monthIndex={monthIndex}
            onMonthIndexChange={setMonthIndex}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            eventsByDate={analytics.eventsByDate}
          />
        </div>
      </div>

      {/* Bottom Bento Row: TeamBoard Q&A + Headcount Donut + Recent Notices */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12 items-stretch">
        <div className="xl:col-span-4 flex flex-col [&>section]:flex-1">
          <TeamAssistantCard
            context={{
              analytics,
              selectedDateKey,
              selectedDateLabel,
              selectedDayEvents,
            }}
          />
        </div>

        <div className="xl:col-span-4 flex flex-col [&>section]:flex-1">
          <HeadcountDonutCard
            mode={donutMode}
            onModeChange={setDonutMode}
            donutByMode={analytics.donutByMode}
            theme={theme}
          />
        </div>

        <div className="md:col-span-2 xl:col-span-4 flex flex-col [&>section]:flex-1">
          <RecentNoticesCard
            notices={analytics.recentNotices}
            workspaceScore={analytics.workspaceScore}
          />
        </div>
      </div>
    </div>
  );
}

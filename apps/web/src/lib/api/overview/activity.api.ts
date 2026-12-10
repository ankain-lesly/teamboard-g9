import { useQuery } from '@tanstack/react-query';
import {
  ApiResponse,
  OverviewActivityPayload,
  OverviewBarPoint,
  OverviewChartSeries,
} from '@/lib/types';
import {
  buildCalendarEventsFromData,
  computeNiceScale,
  formatStorageShort,
  toDateKey,
} from './helpers';
import {
  OVERVIEW_QUERY_KEYS,
  OVERVIEW_STATS_CACHE_OPTIONS,
} from './keys';
import { fetchLiveOverviewSnapshot } from './liveData';

export async function buildOverviewActivity(): Promise<OverviewActivityPayload> {
  const { stats, departments, announcements, documents, categories, feedback } =
    await fetchLiveOverviewSnapshot();

  const allEvents = buildCalendarEventsFromData({
    announcements,
    documents,
    feedback,
  });

  // Build rolling 7-day activity buckets ending today
  const today = new Date();
  const activityBars: OverviewBarPoint[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    const key = toDateKey(d.toISOString());
    const label = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    const matched = allEvents.filter((ev) => ev.dateKey === key);
    const count = matched.length;
    const noticeCount = matched.filter((e) => e.type === 'announcement').length;
    const docCount = matched.filter((e) => e.type === 'document').length;

    return {
      id: `day-${key}`,
      label,
      value: count,
      displayValue: `${count}`,
      metaText: `${noticeCount} notices · ${docCount} files`,
      deltaPercent: count > 0 ? `+${count}` : '0',
      isDefaultHighlighted: i === 6,
      drilldown: {
        route: docCount > noticeCount ? '/documents' : '/announcements',
        label: `View ${label} activity`,
      },
    };
  });

  const maxActivity = Math.max(...activityBars.map((b) => b.value), 4);
  const activityScale = computeNiceScale(maxActivity + 1);
  const totalActivityCount = allEvents.length;

  const activitySeries: OverviewChartSeries = {
    mode: 'Activity',
    title: 'Workspace Activity',
    totalFormatted: `${totalActivityCount} events`,
    totalNumeric: totalActivityCount,
    deltaPercent: `${stats.pinned_announcements} pinned`,
    comparisonText: `${stats.total_announcements} notices · ${stats.total_documents} shared files`,
    yTicks: activityScale.yTicks,
    maxScale: activityScale.maxScale,
    unitSuffix: 'events',
    bars: activityBars,
  };

  const deptBars: OverviewBarPoint[] = departments.map((dept, index) => ({
    id: dept.id,
    label: dept.name.length > 8 ? `${dept.name.slice(0, 7)}…` : dept.name,
    value: dept.employeeCount,
    displayValue: `${dept.employeeCount}`,
    metaText: `${dept.name} · ${dept.announcementCount} notices`,
    deltaPercent: `${dept.announcementCount}n`,
    isDefaultHighlighted: index === 0,
    drilldown: {
      route: '/directory',
      departmentId: dept.id,
      label: `Open ${dept.name} in Directory`,
    },
  }));

  const maxDept = Math.max(...deptBars.map((b) => b.value), 4);
  const deptScale = computeNiceScale(maxDept + 1);

  const departmentsSeries: OverviewChartSeries = {
    mode: 'Departments',
    title: 'Department Capacity',
    totalFormatted: `${stats.active_employees} active`,
    totalNumeric: stats.active_employees,
    deltaPercent: `${stats.total_departments} teams`,
    comparisonText: `${stats.total_employees} total profiles in directory`,
    yTicks: deptScale.yTicks,
    maxScale: deptScale.maxScale,
    unitSuffix: 'staff',
    bars: deptBars,
  };

  const storageBars: OverviewBarPoint[] = categories.map((cat, index) => {
    const catDocs = documents.filter((d) => d.categoryId === cat.id);
    const bytes = catDocs.reduce((s, d) => s + d.fileSize, 0);
    const kbValue = Math.max(0, Math.round(bytes / 1000));
    return {
      id: cat.id,
      label: cat.name.length > 9 ? `${cat.name.slice(0, 8)}…` : cat.name,
      value: kbValue,
      displayValue: formatStorageShort(bytes),
      metaText: `${cat.name} · ${catDocs.length} files`,
      deltaPercent: `${catDocs.length}f`,
      isDefaultHighlighted: index === 0,
      drilldown: {
        route: '/documents',
        categoryId: cat.id,
        label: `Open ${cat.name} files`,
      },
    };
  });

  const maxStorageKb = Math.max(...storageBars.map((b) => b.value), 1000);
  const storageScale = computeNiceScale(Math.ceil(maxStorageKb / 100) * 100);

  const storageSeries: OverviewChartSeries = {
    mode: 'Storage',
    title: 'Document Storage',
    totalFormatted: formatStorageShort(stats.total_storage_bytes),
    totalNumeric: Math.round(stats.total_storage_bytes / 1000),
    deltaPercent: `${stats.total_documents} files`,
    comparisonText: `Across ${stats.total_document_categories} shared categories`,
    yTicks: storageScale.yTicks,
    maxScale: storageScale.maxScale,
    unitSuffix: 'KB',
    bars: storageBars,
  };

  return {
    seriesByMode: {
      Activity: activitySeries,
      Departments: departmentsSeries,
      Storage: storageSeries,
    },
  };
}

export function useOverviewActivityQuery() {
  return useQuery({
    queryKey: OVERVIEW_QUERY_KEYS.activity,
    queryFn: async (): Promise<ApiResponse<OverviewActivityPayload>> => ({
      data: await buildOverviewActivity(),
    }),
    ...OVERVIEW_STATS_CACHE_OPTIONS,
  });
}

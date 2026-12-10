import { useQuery } from '@tanstack/react-query';
import {
  ApiResponse,
  OverviewActivityPayload,
  OverviewBarPoint,
  OverviewChartSeries,
} from '@/lib/types';
import {
  getWorkspaceCategoriesSnapshot,
  getWorkspaceDocumentsSnapshot,
} from '../documents.api';
import {
  mockAnnouncements,
  mockDepartments,
  mockEmployees,
  simulateLatency,
} from '../mockDb';
import {
  collectAllCalendarEvents,
  computeNiceScale,
  formatStorageShort,
  SHORT_CAT_LABELS,
  SHORT_DEPT_LABELS,
  toDateKey,
} from './helpers';
import {
  OVERVIEW_QUERY_KEYS,
  OVERVIEW_STATS_CACHE_OPTIONS,
} from './keys';

export function buildOverviewActivity(): OverviewActivityPayload {
  const activeEmployees = mockEmployees.filter((e) => e.user.isActive);
  const pinnedNotices = mockAnnouncements.filter((a) => a.isPinned);
  const docs = getWorkspaceDocumentsSnapshot();
  const categories = getWorkspaceCategoriesSnapshot();
  const totalStorageBytes = docs.reduce((sum, d) => sum + d.fileSize, 0);
  const allEvents = collectAllCalendarEvents();

  const activityBuckets: Array<{
    id: string;
    label: string;
    matchPrefix: string[];
    route: '/announcements' | '/documents' | '/directory';
    isDefault?: boolean;
  }> = [
    {
      id: 'b-nov-w1',
      label: 'Nov 12',
      matchPrefix: ['2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15'],
      route: '/documents',
    },
    {
      id: 'b-nov-w2',
      label: 'Nov 18',
      matchPrefix: ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20'],
      route: '/documents',
    },
    {
      id: 'b-nov-w3',
      label: 'Nov 22',
      matchPrefix: ['2026-11-21', '2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25'],
      route: '/announcements',
    },
    {
      id: 'b-nov-w4',
      label: 'Nov 28',
      matchPrefix: ['2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30'],
      route: '/announcements',
    },
    {
      id: 'b-dec-1',
      label: 'Dec 1–2',
      matchPrefix: ['2026-12-01', '2026-12-02'],
      route: '/documents',
    },
    {
      id: 'b-dec-3',
      label: 'Dec 3–4',
      matchPrefix: ['2026-12-03', '2026-12-04'],
      route: '/announcements',
    },
    {
      id: 'b-dec-5',
      label: 'Dec 5–6',
      matchPrefix: ['2026-12-05', '2026-12-06'],
      route: '/announcements',
      isDefault: true,
    },
    {
      id: 'b-dec-7',
      label: 'Dec 7+',
      matchPrefix: ['2026-12-07', '2026-12-08', '2026-12-09', toDateKey(new Date().toISOString())],
      route: '/announcements',
    },
  ];

  const activityBars: OverviewBarPoint[] = activityBuckets.map((bucket) => {
    const matched = allEvents.filter((ev) =>
      bucket.matchPrefix.some((p) => ev.dateKey === p)
    );
    const count = matched.length;
    const noticeCount = matched.filter((e) => e.type === 'announcement').length;
    const docCount = matched.filter((e) => e.type === 'document').length;
    return {
      id: bucket.id,
      label: bucket.label,
      value: count,
      displayValue: `${count}`,
      metaText: `${noticeCount} notices · ${docCount} files`,
      deltaPercent: `+${Math.max(1, count)}`,
      isDefaultHighlighted: bucket.isDefault,
      drilldown: {
        route: bucket.route,
        label: `View ${bucket.label} activity`,
      },
    };
  });

  const maxActivity = Math.max(...activityBars.map((b) => b.value), 6);
  const activityScale = computeNiceScale(maxActivity + 1);
  const totalActivityCount = activityBars.reduce((s, b) => s + b.value, 0);

  const activitySeries: OverviewChartSeries = {
    mode: 'Activity',
    title: 'Workspace Activity',
    totalFormatted: `${totalActivityCount} events`,
    totalNumeric: totalActivityCount,
    deltaPercent: `${pinnedNotices.length} pinned`,
    comparisonText: `${mockAnnouncements.length} notices · ${docs.length} shared files`,
    yTicks: activityScale.yTicks,
    maxScale: activityScale.maxScale,
    unitSuffix: 'events',
    bars: activityBars,
  };

  const deptBars: OverviewBarPoint[] = mockDepartments.map((dept, index) => {
    const headcount = activeEmployees.filter(
      (e) => e.departmentId === dept.id
    ).length;
    const notices = mockAnnouncements.filter(
      (a) => a.departmentId === dept.id
    ).length;
    return {
      id: dept.id,
      label: SHORT_DEPT_LABELS[dept.id] ?? dept.name.slice(0, 7),
      value: headcount,
      displayValue: `${headcount}`,
      metaText: `${dept.name} · ${notices} notices`,
      deltaPercent: `${notices}n`,
      isDefaultHighlighted: index === 1,
      drilldown: {
        route: '/directory',
        departmentId: dept.id,
        label: `Open ${dept.name} in Directory`,
      },
    };
  });

  const maxDept = Math.max(...deptBars.map((b) => b.value), 4);
  const deptScale = computeNiceScale(maxDept + 1);

  const departmentsSeries: OverviewChartSeries = {
    mode: 'Departments',
    title: 'Department Capacity',
    totalFormatted: `${activeEmployees.length} active`,
    totalNumeric: activeEmployees.length,
    deltaPercent: `${mockDepartments.length} teams`,
    comparisonText: `${mockEmployees.length} total profiles in directory`,
    yTicks: deptScale.yTicks,
    maxScale: deptScale.maxScale,
    unitSuffix: 'staff',
    bars: deptBars,
  };

  const storageBars: OverviewBarPoint[] = categories.map(
    (cat, index) => {
      const catDocs = docs.filter((d) => d.categoryId === cat.id);
      const bytes = catDocs.reduce((s, d) => s + d.fileSize, 0);
      const kbValue = Math.max(100, Math.round(bytes / 1000));
      return {
        id: cat.id,
        label: SHORT_CAT_LABELS[cat.id] ?? cat.name.slice(0, 8),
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
    }
  );

  const maxStorageKb = Math.max(...storageBars.map((b) => b.value), 1000);
  const storageScale = computeNiceScale(Math.ceil(maxStorageKb / 100) * 100);

  const storageSeries: OverviewChartSeries = {
    mode: 'Storage',
    title: 'Document Storage',
    totalFormatted: formatStorageShort(totalStorageBytes),
    totalNumeric: Math.round(totalStorageBytes / 1000),
    deltaPercent: `${docs.length} files`,
    comparisonText: `Across ${categories.length} shared categories`,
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
    queryFn: () =>
      simulateLatency<ApiResponse<OverviewActivityPayload>>(
        { data: buildOverviewActivity() },
        140
      ),
    ...OVERVIEW_STATS_CACHE_OPTIONS,
  });
}

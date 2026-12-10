import { useQuery } from '@tanstack/react-query';
import {
  ApiResponse,
  DonutSliceItem,
  HeadcountDonutMode,
  HeadcountDonutSeries,
  OverviewAnalyticsPayload,
  OverviewBarPoint,
  OverviewCalendarEvent,
  OverviewCalendarMonth,
  OverviewChartMode,
  OverviewChartSeries,
  Role,
} from '@/lib/types';
import {
  mockAnnouncements,
  mockDepartments,
  mockDocumentCategories,
  mockDocuments,
  mockEmployees,
  mockFeedbackEntries,
  simulateLatency,
} from './mockDb';

export const OVERVIEW_QUERY_KEY = ['overview'] as const;

const PALETTE_PAIRS = [
  { dark: '#6CA6FF', light: '#4B8DF8' },
  { dark: '#22C55E', light: '#16A34A' },
  { dark: '#F97316', light: '#EA580C' },
  { dark: '#A855F7', light: '#9333EA' },
  { dark: '#EAB308', light: '#D97706' },
  { dark: '#06B6D4', light: '#0891B2' },
];

const SHORT_DEPT_LABELS: Record<string, string> = {
  'dept-ops': 'Ops',
  'dept-eng': 'Eng',
  'dept-design': 'Design',
  'dept-hr': 'People',
  'dept-sales': 'Sales',
  'dept-cs': 'Success',
};

const SHORT_CAT_LABELS: Record<string, string> = {
  'cat-hr': 'HR',
  'cat-eng': 'Eng Docs',
  'cat-onboard': 'Onboard',
  'cat-finance': 'Finance',
};

function toDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '2026-12-08';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function buildCalendarMonth(
  year: number,
  month1Based: number,
  defaultSelectedDay: number
): OverviewCalendarMonth {
  const firstDay = new Date(year, month1Based - 1, 1);
  const daysInMonth = new Date(year, month1Based, 0).getDate();
  // Monday-first index (0 = Mon ... 6 = Sun)
  const leadingEmptyCount = (firstDay.getDay() + 6) % 7;
  const totalCells = leadingEmptyCount + daysInMonth;
  const trailingEmptyCount = (7 - (totalCells % 7)) % 7;
  const label = firstDay.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const key = `${year}-${String(month1Based).padStart(2, '0')}`;

  return {
    key,
    label,
    leadingEmptyCount,
    daysInMonth,
    trailingEmptyCount,
    defaultSelectedDay: Math.min(defaultSelectedDay, daysInMonth),
  };
}

function computeNiceScale(maxValue: number, stepCount = 4): {
  maxScale: number;
  yTicks: number[];
} {
  const safeMax = Math.max(4, maxValue);
  const roughStep = Math.ceil(safeMax / stepCount);
  const niceMax = roughStep * stepCount;
  const yTicks = Array.from({ length: stepCount + 1 }, (_, idx) => idx * roughStep);
  return { maxScale: niceMax, yTicks };
}

function formatStorageShort(bytes: number): string {
  const mb = bytes / 1_000_000;
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1000))} KB`;
}

export function buildOverviewAnalytics(): OverviewAnalyticsPayload {
  const activeEmployees = mockEmployees.filter((e) => e.user.isActive);
  const pinnedNotices = mockAnnouncements.filter((a) => a.isPinned);
  const totalStorageBytes = mockDocuments.reduce((sum, d) => sum + d.fileSize, 0);

  // 1. Calendar Events from all TeamBoard records
  const eventsByDate: Record<string, OverviewCalendarEvent[]> = {};
  const pushEvent = (event: OverviewCalendarEvent) => {
    if (!eventsByDate[event.dateKey]) {
      eventsByDate[event.dateKey] = [];
    }
    eventsByDate[event.dateKey].push(event);
  };

  for (const ann of mockAnnouncements) {
    const authorName = ann.author.profile
      ? `${ann.author.profile.firstName} ${ann.author.profile.lastName}`
      : ann.author.email;
    pushEvent({
      id: `cal-${ann.id}`,
      dateKey: toDateKey(ann.createdAt),
      type: 'announcement',
      typeLabel: ann.isPinned ? 'Pinned Notice' : 'Announcement',
      title: ann.title,
      subtitle: `${authorName} · ${ann.department?.name ?? 'Company-Wide'}`,
      timestamp: ann.createdAt,
      drilldown: {
        route: '/announcements',
        search: ann.title,
        label: 'Open notice',
      },
    });
  }

  for (const doc of mockDocuments) {
    const uploaderName = doc.uploadedBy?.profile
      ? `${doc.uploadedBy.profile.firstName} ${doc.uploadedBy.profile.lastName}`
      : doc.uploadedBy?.email ?? 'TeamBoard';
    pushEvent({
      id: `cal-${doc.id}`,
      dateKey: toDateKey(doc.createdAt),
      type: 'document',
      typeLabel: 'File Upload',
      title: doc.title,
      subtitle: `${doc.category.name} · ${uploaderName}`,
      timestamp: doc.createdAt,
      drilldown: {
        route: '/documents',
        categoryId: doc.categoryId,
        search: doc.title,
        label: 'Open document',
      },
    });
  }

  for (const emp of mockEmployees) {
    const createdKey = toDateKey(emp.user.createdAt);
    const updatedKey = toDateKey(emp.user.updatedAt);
    const fullName = `${emp.firstName} ${emp.lastName}`;
    const isRecentCreate = createdKey.startsWith('2026-11') || createdKey.startsWith('2026-12');
    const eventDateKey = isRecentCreate ? createdKey : updatedKey;
    const isAdded = eventDateKey === createdKey;

    pushEvent({
      id: `cal-${emp.id}`,
      dateKey: eventDateKey,
      type: 'employee',
      typeLabel: isAdded ? 'Employee Joined' : 'Profile Updated',
      title: fullName,
      subtitle: `${emp.jobTitle} · ${emp.department.name}`,
      timestamp: isAdded ? emp.user.createdAt : emp.user.updatedAt,
      drilldown: {
        route: '/directory',
        search: fullName,
        label: 'View profile',
      },
    });
  }

  for (const fb of mockFeedbackEntries) {
    pushEvent({
      id: `cal-${fb.id}`,
      dateKey: toDateKey(fb.createdAt),
      type: 'feedback',
      typeLabel: 'Feedback',
      title: fb.subject,
      subtitle: `Category: ${fb.category.toLowerCase()}`,
      timestamp: fb.createdAt,
      drilldown: {
        route: '/feedback',
        label: 'View feedback',
      },
    });
  }

  // Sort each day's events chronologically (newest first)
  Object.values(eventsByDate).forEach((list) =>
    list.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
  );

  // Calendar months: Nov 2026, Dec 2026, Jan 2027 (plus current month if outside)
  const calendarMonths: OverviewCalendarMonth[] = [
    buildCalendarMonth(2026, 11, 29),
    buildCalendarMonth(2026, 12, 6),
    buildCalendarMonth(2027, 1, 5),
  ];
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  if (!calendarMonths.some((m) => m.key === currentMonthKey)) {
    calendarMonths.push(
      buildCalendarMonth(now.getFullYear(), now.getMonth() + 1, now.getDate())
    );
  }

  // 2. Hero Bar Series: Activity, Departments, Storage
  // Activity: Group recent events across the last 8 active 3-day / weekly buckets in Nov-Dec 2026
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

  const allEvents = Object.values(eventsByDate).flat();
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
    comparisonText: `${mockAnnouncements.length} notices · ${mockDocuments.length} shared files`,
    yTicks: activityScale.yTicks,
    maxScale: activityScale.maxScale,
    unitSuffix: 'events',
    bars: activityBars,
  };

  // Departments series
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
      isDefaultHighlighted: index === 1, // Engineering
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

  // Storage series
  const storageBars: OverviewBarPoint[] = mockDocumentCategories.map(
    (cat, index) => {
      const catDocs = mockDocuments.filter((d) => d.categoryId === cat.id);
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
    deltaPercent: `${mockDocuments.length} files`,
    comparisonText: `Across ${mockDocumentCategories.length} shared categories`,
    yTicks: storageScale.yTicks,
    maxScale: storageScale.maxScale,
    unitSuffix: 'KB',
    bars: storageBars,
  };

  // 3. Headcount Donut Series ('By Department' and 'By Role')
  const deptSlicesRaw = mockDepartments.map((dept, idx) => {
    const count = activeEmployees.filter(
      (e) => e.departmentId === dept.id
    ).length;
    const palette = PALETTE_PAIRS[idx % PALETTE_PAIRS.length];
    return {
      id: dept.id,
      label: dept.name,
      count,
      colorDark: palette.dark,
      colorLight: palette.light,
      drilldown: {
        route: '/directory' as const,
        departmentId: dept.id,
        label: `Filter ${dept.name}`,
      },
    };
  });

  const deptTotal = Math.max(1, activeEmployees.length);
  const deptSlices: DonutSliceItem[] = deptSlicesRaw.map((s) => ({
    ...s,
    percentage: Math.round((s.count / deptTotal) * 100),
  }));
  const largestDept = [...deptSlices].sort((a, b) => b.count - a.count)[0];

  const byDeptDonut: HeadcountDonutSeries = {
    mode: 'By Department',
    totalNumeric: activeEmployees.length,
    totalLabel: 'Active Staff',
    defaultActiveSliceId: largestDept?.id ?? deptSlices[0]?.id ?? 'dept-eng',
    insight: largestDept
      ? `${largestDept.label} leads headcount with ${largestDept.count} active teammates (${largestDept.percentage}% of active staff).`
      : 'No active department assignments yet.',
    slices: deptSlices,
  };

  const roleDefs: Array<{ role: Role; label: string; idx: number }> = [
    { role: Role.ADMIN, label: 'Admins', idx: 0 },
    { role: Role.EMPLOYEE, label: 'Employees', idx: 1 },
    { role: Role.VIEWER, label: 'Viewers', idx: 2 },
  ];
  const totalEmp = Math.max(1, mockEmployees.length);
  const roleSlices: DonutSliceItem[] = roleDefs.map((r) => {
    const count = mockEmployees.filter((e) => e.user.role === r.role).length;
    const palette = PALETTE_PAIRS[r.idx];
    return {
      id: r.role,
      label: r.label,
      count,
      percentage: Math.round((count / totalEmp) * 100),
      colorDark: palette.dark,
      colorLight: palette.light,
      drilldown: {
        route: '/directory',
        role: r.role,
        label: `View ${r.label}`,
      },
    };
  });

  const byRoleDonut: HeadcountDonutSeries = {
    mode: 'By Role',
    totalNumeric: mockEmployees.length,
    totalLabel: 'Directory Roles',
    defaultActiveSliceId: Role.EMPLOYEE,
    insight: `${
      roleSlices.find((s) => s.id === Role.EMPLOYEE)?.count ?? 0
    } standard employees and ${
      roleSlices.find((s) => s.id === Role.ADMIN)?.count ?? 0
    } workspace admins are currently provisioned.`,
    slices: roleSlices,
  };

  // 4. Recent Notices & Workspace Health Score (0-100)
  const sortedNotices = [...mockAnnouncements].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const activeRatio = activeEmployees.length / Math.max(1, mockEmployees.length);
  const pinnedCoverage = Math.min(1, pinnedNotices.length / 2);
  const docCoverage = Math.min(
    1,
    mockDocuments.length / Math.max(1, mockDocumentCategories.length * 2)
  );
  const workspaceScore = Math.min(
    100,
    Math.round(activeRatio * 45 + pinnedCoverage * 25 + docCoverage * 30)
  );

  // 5. Digest for Assistant Card
  const shortText = `${activeEmployees.length} active teammates across ${mockDepartments.length} departments, with ${pinnedNotices.length} pinned company notices and ${mockDocuments.length} shared documents (${formatStorageShort(totalStorageBytes)}).`;
  const fullText = `${shortText} ${
    largestDept ? `${largestDept.label} is our largest team (${largestDept.count} active). ` : ''
  }Board coverage stands at ${workspaceScore}/100 with ${mockFeedbackEntries.length} open feedback items logged.`;

  return {
    seriesByMode: {
      Activity: activitySeries,
      Departments: departmentsSeries,
      Storage: storageSeries,
    },
    calendarMonths,
    eventsByDate,
    donutByMode: {
      'By Department': byDeptDonut,
      'By Role': byRoleDonut,
    },
    workspaceScore,
    recentNotices: sortedNotices,
    digest: {
      shortText,
      fullText,
      pinnedNoticesCount: pinnedNotices.length,
      activeEmployeesCount: activeEmployees.length,
      totalEmployeesCount: mockEmployees.length,
      totalDepartmentsCount: mockDepartments.length,
      totalDocumentsCount: mockDocuments.length,
      totalStorageBytes,
      feedbackCount: mockFeedbackEntries.length,
    },
  };
}

export function useOverviewAnalyticsQuery() {
  return useQuery({
    queryKey: OVERVIEW_QUERY_KEY,
    queryFn: () =>
      simulateLatency<ApiResponse<OverviewAnalyticsPayload>>(
        { data: buildOverviewAnalytics() },
        140
      ),
  });
}

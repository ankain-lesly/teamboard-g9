import type { AnnouncementWithRelations } from './announcements';
import type { Role } from './auth';

export type OverviewChartMode = 'Activity' | 'Departments' | 'Storage';

export interface OverviewDrilldownTarget {
  route: '/directory' | '/announcements' | '/documents' | '/departments' | '/feedback';
  departmentId?: string;
  categoryId?: string;
  role?: Role;
  pinnedOnly?: boolean;
  search?: string;
  label: string;
}

export interface OverviewBarPoint {
  id: string;
  label: string;
  value: number;
  displayValue: string;
  metaText: string;
  deltaPercent: string;
  isDefaultHighlighted?: boolean;
  drilldown: OverviewDrilldownTarget;
}

export interface OverviewChartSeries {
  mode: OverviewChartMode;
  title: string;
  totalFormatted: string;
  totalNumeric: number;
  deltaPercent: string;
  comparisonText: string;
  yTicks: number[];
  maxScale: number;
  unitSuffix: string;
  bars: OverviewBarPoint[];
}

export type CalendarEventType = 'announcement' | 'document' | 'employee' | 'feedback';

export interface OverviewCalendarEvent {
  id: string;
  dateKey: string; // YYYY-MM-DD
  type: CalendarEventType;
  typeLabel: string;
  title: string;
  subtitle: string;
  timestamp: string;
  drilldown: OverviewDrilldownTarget;
}

export interface OverviewCalendarMonth {
  key: string; // YYYY-MM
  label: string;
  leadingEmptyCount: number;
  daysInMonth: number;
  trailingEmptyCount: number;
  defaultSelectedDay: number;
}

export type HeadcountDonutMode = 'By Department' | 'By Role';

export interface DonutSliceItem {
  id: string;
  label: string;
  count: number;
  percentage: number;
  colorDark: string;
  colorLight: string;
  drilldown: OverviewDrilldownTarget;
}

export interface HeadcountDonutSeries {
  mode: HeadcountDonutMode;
  totalNumeric: number;
  totalLabel: string;
  defaultActiveSliceId: string;
  insight: string;
  slices: DonutSliceItem[];
}

export interface OverviewDigest {
  shortText: string;
  fullText: string;
  pinnedNoticesCount: number;
  activeEmployeesCount: number;
  totalEmployeesCount: number;
  totalDepartmentsCount: number;
  totalDocumentsCount: number;
  totalStorageBytes: number;
  feedbackCount: number;
}

export interface WorkspaceCountsPayload {
  activeEmployeesCount: number;
  totalAnnouncementsCount: number;
  totalDocumentsCount: number;
  totalDepartmentsCount: number;
  openFeedbackCount: number;
}

export interface OverviewActivityPayload {
  seriesByMode: Record<OverviewChartMode, OverviewChartSeries>;
}

export interface OverviewCalendarMonthPayload {
  month: OverviewCalendarMonth;
  eventsByDate: Record<string, OverviewCalendarEvent[]>;
}

export interface OverviewDigestPayload {
  digest: OverviewDigest;
}

export interface OverviewHeadcountPayload {
  donutByMode: Record<HeadcountDonutMode, HeadcountDonutSeries>;
}

export interface OverviewNoticesPayload {
  workspaceScore: number;
  recentNotices: AnnouncementWithRelations[];
}

export interface OverviewAnalyticsPayload {
  seriesByMode: Record<OverviewChartMode, OverviewChartSeries>;
  calendarMonths: OverviewCalendarMonth[];
  eventsByDate: Record<string, OverviewCalendarEvent[]>;
  donutByMode: Record<HeadcountDonutMode, HeadcountDonutSeries>;
  workspaceScore: number;
  recentNotices: AnnouncementWithRelations[];
  digest: OverviewDigest;
}

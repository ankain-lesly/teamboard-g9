import { OverviewCalendarEvent, OverviewCalendarMonth } from '@/lib/types';
import {
  getWorkspaceCategoriesSnapshot,
  getWorkspaceDocumentsSnapshot,
} from '../documents.api';
import {
  mockAnnouncements,
  mockEmployees,
  mockFeedbackEntries,
} from '../mockDb';

export const PALETTE_PAIRS = [
  { dark: '#6CA6FF', light: '#4B8DF8' },
  { dark: '#22C55E', light: '#16A34A' },
  { dark: '#F97316', light: '#EA580C' },
  { dark: '#A855F7', light: '#9333EA' },
  { dark: '#EAB308', light: '#D97706' },
  { dark: '#06B6D4', light: '#0891B2' },
];

export const SHORT_DEPT_LABELS: Record<string, string> = {
  'dept-ops': 'Ops',
  'dept-eng': 'Eng',
  'dept-design': 'Design',
  'dept-hr': 'People',
  'dept-sales': 'Sales',
  'dept-cs': 'Success',
};

export const SHORT_CAT_LABELS: Record<string, string> = {
  'cat-hr': 'HR',
  'cat-eng': 'Eng Docs',
  'cat-onboard': 'Onboard',
  'cat-finance': 'Finance',
};

const DEFAULT_SELECTED_DAYS: Record<string, number> = {
  '2026-11': 29,
  '2026-12': 6,
  '2027-01': 5,
};

export function toDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '2026-12-08';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseMonthKey(monthKey: string): { year: number; month1Based: number } {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) {
    return { year: 2026, month1Based: 12 };
  }
  return { year: y, month1Based: m };
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const { year, month1Based } = parseMonthKey(monthKey);
  const d = new Date(year, month1Based - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function defaultSelectedDayForMonth(monthKey: string): number {
  if (DEFAULT_SELECTED_DAYS[monthKey]) {
    return DEFAULT_SELECTED_DAYS[monthKey];
  }
  const { year, month1Based } = parseMonthKey(monthKey);
  const now = new Date();
  if (now.getFullYear() === year && now.getMonth() + 1 === month1Based) {
    return now.getDate();
  }
  return 1;
}

export function buildCalendarMonthMeta(monthKey: string): OverviewCalendarMonth {
  const { year, month1Based } = parseMonthKey(monthKey);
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

  return {
    key: `${year}-${String(month1Based).padStart(2, '0')}`,
    label,
    leadingEmptyCount,
    daysInMonth,
    trailingEmptyCount,
    defaultSelectedDay: Math.min(defaultSelectedDayForMonth(monthKey), daysInMonth),
  };
}

export function collectAllCalendarEvents(): OverviewCalendarEvent[] {
  const events: OverviewCalendarEvent[] = [];

  for (const ann of mockAnnouncements) {
    const authorName = ann.author.profile
      ? `${ann.author.profile.firstName} ${ann.author.profile.lastName}`
      : ann.author.email;
    events.push({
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

  for (const doc of getWorkspaceDocumentsSnapshot()) {
    const uploaderName = doc.uploadedBy?.profile
      ? `${doc.uploadedBy.profile.firstName} ${doc.uploadedBy.profile.lastName}`
      : doc.uploadedBy?.email ?? 'TeamBoard';
    events.push({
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

    events.push({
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
    events.push({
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

  return events;
}

export function computeNiceScale(maxValue: number, stepCount = 4): {
  maxScale: number;
  yTicks: number[];
} {
  const safeMax = Math.max(4, maxValue);
  const roughStep = Math.ceil(safeMax / stepCount);
  const niceMax = roughStep * stepCount;
  const yTicks = Array.from({ length: stepCount + 1 }, (_, idx) => idx * roughStep);
  return { maxScale: niceMax, yTicks };
}

export function formatStorageShort(bytes: number): string {
  const mb = bytes / 1_000_000;
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1000))} KB`;
}

export function computeWorkspaceCoverageScore(): number {
  const activeEmployees = mockEmployees.filter((e) => e.user.isActive);
  const pinnedNotices = mockAnnouncements.filter((a) => a.isPinned);
  const docs = getWorkspaceDocumentsSnapshot();
  const categories = getWorkspaceCategoriesSnapshot();

  const activeRatio = activeEmployees.length / Math.max(1, mockEmployees.length);
  const pinnedCoverage = Math.min(1, pinnedNotices.length / 2);
  const docCoverage = Math.min(
    1,
    docs.length / Math.max(1, categories.length * 2)
  );
  return Math.min(
    100,
    Math.round(activeRatio * 45 + pinnedCoverage * 25 + docCoverage * 30)
  );
}

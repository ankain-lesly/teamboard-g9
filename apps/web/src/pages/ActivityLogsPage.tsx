import React, { useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Download,
  History,
  Search,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  exportActivityLogsCsv,
  useActivityLogsQuery,
} from '@/lib/api/activityLogs.api';
import { useDepartmentsQuery } from '@/lib/api/departments.api';
import { usePermissions } from '../stores/useSessionStore';
import { useUiStore } from '../stores/useUiStore';

const ACTION_OPTIONS = [
  { value: 'all', label: 'All actions' },
  { value: 'department', label: 'Departments' },
  { value: 'announcement', label: 'Announcements' },
  { value: 'document', label: 'Documents' },
  { value: 'event', label: 'Events' },
  { value: 'employee', label: 'Employees' },
];

function formatTimestamp(iso: string) {
  const date = new Date(iso);
  return {
    date: date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    time: date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    }),
  };
}

function actionLabel(action: string) {
  const normalized = action.replace(/[._-]+/g, ' ').trim();
  return normalized.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function actionTone(action: string) {
  if (action.includes('deleted') || action.includes('deactivated')) {
    return 'border-red-400/30 bg-red-400/10 text-red-600 dark:text-red-400';
  }
  if (action.includes('created') || action.includes('uploaded') || action.includes('assigned')) {
    return 'border-emerald-400/30 bg-emerald-400/10 text-emerald-700 dark:text-emerald-400';
  }
  return 'border-[var(--border-card)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]';
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

const METADATA_LABELS: Record<string, string> = {
  old_role: 'Previous role',
  new_role: 'New role',
  old_department_id: 'Previous department',
  new_department_id: 'New department',
  old_job_title: 'Previous job title',
  new_job_title: 'New job title',
  old_phone: 'Previous phone',
  new_phone: 'New phone',
  old_is_active: 'Previous status',
  new_is_active: 'New status',
  old_first_name: 'Previous first name',
  new_first_name: 'New first name',
  old_last_name: 'Previous last name',
  new_last_name: 'New last name',
  old_name: 'Previous name',
  new_name: 'New name',
  old_head_id: 'Previous head',
  new_head_id: 'New head',
  old_is_pinned: 'Previously pinned',
  new_is_pinned: 'Now pinned',
};

function formatMetadataValue(key: string, value: unknown) {
  if (typeof value === 'boolean') {
    if (key.includes('is_active')) return value ? 'Active' : 'Inactive';
    return value ? 'Yes' : 'No';
  }
  if (value === null || value === '') return 'Unassigned';
  return String(value);
}

function getChangedMetadata(metadata: Record<string, unknown> | null) {
  if (!metadata) return [];

  const entries: Array<{ key: string; label: string; before: unknown; after: unknown }> = [];
  const pairs = [
    ['old_role', 'new_role'],
    ['old_department_id', 'new_department_id'],
    ['old_job_title', 'new_job_title'],
    ['old_phone', 'new_phone'],
    ['old_is_active', 'new_is_active'],
    ['old_first_name', 'new_first_name'],
    ['old_last_name', 'new_last_name'],
    ['old_name', 'new_name'],
    ['old_head_id', 'new_head_id'],
    ['old_is_pinned', 'new_is_pinned'],
  ] as const;

  for (const [beforeKey, afterKey] of pairs) {
    if (!(beforeKey in metadata) && !(afterKey in metadata)) continue;
    const before = metadata[beforeKey];
    const after = metadata[afterKey];
    if (before === after) continue;
    entries.push({
      key: beforeKey,
      label: METADATA_LABELS[beforeKey] ?? beforeKey,
      before,
      after,
    });
  }
  return entries;
}

export function ActivityLogsPage() {
  const { isAdmin } = usePermissions();
  const showToast = useUiStore((state) => state.showToast);
  const [departmentId, setDepartmentId] = useState('all');
  const [action, setAction] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);
  const departmentsQuery = useDepartmentsQuery();
  const departments = departmentsQuery.data?.data ?? [];
  const logsQuery = useActivityLogsQuery({
    departmentId: isAdmin ? departmentId : undefined,
    action,
    search,
    page,
    perPage: 20,
  });

  async function handleExport() {
    setIsExporting(true);
    try {
      const count = await exportActivityLogsCsv({
        departmentId: isAdmin ? departmentId : undefined,
        action,
        search,
      });
      showToast(
        count === 1
          ? 'Exported 1 activity log'
          : `Exported ${count} activity logs`
      );
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : 'Unable to export activity logs.',
        'info'
      );
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div
      aria-label="Activity audit log"
      className="flex flex-1 flex-col gap-4 p-4 sm:p-6 lg:p-7"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-[var(--accent-blue)]" />
            <h1 className="font-display text-fluid-title font-semibold tracking-tight text-[var(--text-primary)]">
              Activity Logs
            </h1>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            A chronological record of major workspace changes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--border-card)] bg-[var(--bg-card)] px-3 py-1.5 text-[10px] font-semibold text-[var(--text-secondary)]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            {isAdmin ? 'Admin · All departments' : 'Department scoped'}
          </span>
          <Button
            type="button"
            variant="outline"
            disabled={isExporting}
            onClick={handleExport}
            className="h-9 rounded-full border-[var(--border-card)] bg-[var(--bg-card)] px-3 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            {isExporting ? 'Exporting...' : 'Export CSV'}
          </Button>
        </div>
      </header>

      <section
        aria-label="Activity log filters"
        className="flex flex-col gap-3 rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-4 lg:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search summaries or people..."
            className="h-9 rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] pl-9 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <Select
              value={departmentId}
              onValueChange={(value) => {
                if (value) {
                  setDepartmentId(value);
                  setPage(1);
                }
              }}
            >
              <SelectTrigger className="h-9 min-w-[165px] rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 text-xs">
                <SelectValue>
                  {departmentId === 'all'
                    ? 'All Departments'
                    : departments.find((department) => department.id === departmentId)?.name ??
                      'Department'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] text-xs">
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((department) => (
                  <SelectItem key={department.id} value={department.id}>
                    {department.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Select
            value={action}
            onValueChange={(value) => {
              if (value) {
                setAction(value);
                setPage(1);
              }
            }}
          >
            <SelectTrigger className="h-9 min-w-[145px] rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 text-xs">
              <SelectValue>
                {ACTION_OPTIONS.find((option) => option.value === action)?.label ??
                  'All actions'}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] text-xs">
              {ACTION_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      {logsQuery.isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-20 rounded-[16px]" />
          ))}
        </div>
      ) : logsQuery.isError ? (
        <section className="rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-8 text-center">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Activity logs could not be loaded.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => logsQuery.refetch()}
            className="mt-3 rounded-full text-xs"
          >
            Retry
          </Button>
        </section>
      ) : (logsQuery.data?.data.length ?? 0) === 0 ? (
        <section className="flex min-h-52 flex-col items-center justify-center rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-8 text-center">
          <History className="h-8 w-8 text-[var(--text-muted)]" />
          <h2 className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
            No activity found
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Major changes matching these filters will appear here.
          </p>
        </section>
      ) : (
        <section className="overflow-hidden rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)]">
          <ul className="divide-y divide-[var(--border-subtle)]">
            {logsQuery.data?.data.map((log) => {
              const timestamp = formatTimestamp(log.createdAt);
              const metadataChanges = getChangedMetadata(log.metadata);
              return (
                <li key={log.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <Avatar className="h-9 w-9 shrink-0">
                      <AvatarFallback className="bg-[var(--bg-elevated)] text-[10px] font-semibold text-[var(--text-primary)]">
                        {initials(log.actor?.fullName || 'System')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)]">
                          <UserRound className="h-3 w-3 text-[var(--text-muted)]" />
                          {log.actor?.fullName ?? 'System'}
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-[9px] font-semibold ${actionTone(log.action)}`}>
                          {actionLabel(log.action)}
                        </span>
                        {log.department ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[9px] font-medium text-[var(--text-secondary)]">
                            <Building2 className="h-2.5 w-2.5" />
                            {log.department.name}
                          </span>
                        ) : (
                          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[9px] font-medium text-[var(--text-muted)]">
                            Company-wide
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {log.summary}
                      </p>
                      {metadataChanges.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {metadataChanges.map((change) => {
                            const beforeValue =
                              change.key.includes('department_id')
                                ? departments.find(
                                    (department) =>
                                      department.id === change.before
                                  )?.name ?? 'Unassigned'
                                : formatMetadataValue(change.key, change.before);
                            const afterValue =
                              change.key.includes('department_id')
                                ? departments.find(
                                    (department) =>
                                      department.id === change.after
                                  )?.name ?? 'Unassigned'
                                : formatMetadataValue(
                                    change.key.replace(/^old_/, 'new_'),
                                    change.after
                                  );
                            return (
                              <span
                                key={`${change.key}-${change.after}`}
                                className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[9.5px] text-[var(--text-secondary)]"
                              >
                                <span className="font-medium">{change.label.replace(/^Previous\s+/i, '')}:</span>
                                <span className="line-through opacity-60">{beforeValue}</span>
                                <span aria-hidden="true">→</span>
                                <span className="font-semibold text-[var(--text-primary)]">
                                  {afterValue}
                                </span>
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0 text-left sm:text-right">
                    <p className="text-[11px] font-medium text-[var(--text-primary)]">
                      {timestamp.date}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                      {timestamp.time}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {(logsQuery.data?.meta.totalPages ?? 1) > 1 && (
        <nav className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>Page {logsQuery.data?.meta.page} of {logsQuery.data?.meta.totalPages}</span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              className="rounded-full"
            >
              <ChevronLeft /> Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= (logsQuery.data?.meta.totalPages ?? 1)}
              onClick={() => setPage((value) => value + 1)}
              className="rounded-full"
            >
              Next <ChevronRight />
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
}

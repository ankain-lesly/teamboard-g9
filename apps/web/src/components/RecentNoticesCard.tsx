import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Pin, PinOff, Plus, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useCreateAnnouncementMutation,
  useTogglePinAnnouncementMutation,
} from '@/lib/api/announcements.api';
import { useDepartmentsQuery } from '@/lib/api/departments.api';
import { AnnouncementWithRelations } from '@/lib/types';
import { usePermissions } from '../stores/useSessionStore';
import { useUiStore } from '../stores/useUiStore';
import { navigateWithDrilldown } from '../utils/drilldownNavigation';

interface RecentNoticesCardProps {
  notices?: AnnouncementWithRelations[];
  workspaceScore?: number;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

const TOTAL_TICK_BARS = 32;

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function RecentNoticesCard({
  notices,
  workspaceScore = 0,
  isLoading = false,
  isError = false,
  onRetry,
}: RecentNoticesCardProps) {
  const navigate = useNavigate();
  const { canCreateAnnouncement, canPinAnnouncement } = usePermissions();
  const showToast = useUiStore((s) => s.showToast);

  const [composeOpen, setComposeOpen] = useState(false);
  const [selectedNotice, setSelectedNotice] =
    useState<AnnouncementWithRelations | null>(null);

  // Compose state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [scopeDeptId, setScopeDeptId] = useState('company-wide');
  const [pinOnCreate, setPinOnCreate] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: departmentsData } = useDepartmentsQuery();
  const departments = departmentsData?.data ?? [];
  const createAnnouncement = useCreateAnnouncementMutation();
  const togglePin = useTogglePinAnnouncementMutation();

  const noticeList = notices ?? [];
  const visibleNotices = noticeList.slice(0, 3);
  const filledTicks = Math.round((workspaceScore / 100) * TOTAL_TICK_BARS);

  function openCompose() {
    setTitle('');
    setContent('');
    setScopeDeptId('company-wide');
    setPinOnCreate(false);
    setFormError(null);
    setComposeOpen(true);
  }

  function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setFormError('Headline and message are required.');
      return;
    }

    createAnnouncement.mutate(
      {
        title,
        content,
        departmentId: scopeDeptId === 'company-wide' ? null : scopeDeptId,
        isPinned: canPinAnnouncement ? pinOnCreate : false,
      },
      {
        onSuccess: () => {
          setComposeOpen(false);
          showToast('Announcement published to TeamBoard');
        },
      }
    );
  }

  function handleTogglePin(notice: AnnouncementWithRelations) {
    const nextPinned = !notice.isPinned;
    togglePin.mutate(
      { id: notice.id, isPinned: nextPinned },
      {
        onSuccess: () => {
          showToast(
            nextPinned ? 'Pinned notice to top' : 'Unpinned notice'
          );
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : 'Unable to update pin state.',
            'info'
          );
        },
      }
    );
  }

  if (isLoading) {
    return (
      <section
        aria-label="Loading Recent Notices"
        className="flex flex-col justify-between rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5"
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-6 w-32 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>

          <Skeleton className="mt-4 h-9 w-full rounded-[14px]" />

          <div className="mt-3 divide-y divide-[var(--border-subtle)]">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="space-y-1.5 py-3">
                <Skeleton className="h-3 w-32 rounded" />
                <Skeleton className="h-4 w-4/5 rounded" />
                <Skeleton className="h-3 w-24 rounded" />
              </div>
            ))}
          </div>
        </div>

        <div className="pt-2">
          <Skeleton className="h-4 w-32 rounded" />
        </div>
      </section>
    );
  }

  if (isError || notices === undefined) {
    return (
      <section
        aria-label="Recent Notices Error"
        className="flex min-h-[296px] flex-col items-center justify-center gap-3 rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 text-center"
      >
        <p className="text-sm font-medium text-[var(--text-primary)]">
          Unable to load recent notices
        </p>
        {onRetry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="rounded-full text-xs"
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Retry
          </Button>
        )}
      </section>
    );
  }

  return (
    <>
      <section
        aria-labelledby="recent-notices-heading"
        className="flex flex-col justify-between rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 transition-colors duration-200"
      >
        <div>
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <h2
              id="recent-notices-heading"
              className="text-fluid-card-title font-medium text-[var(--text-primary)]"
            >
              Recent Notices
            </h2>

            {canCreateAnnouncement && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={openCompose}
                aria-label="Post new announcement"
                className="h-8 w-8 rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-blue)]"
              >
                <Plus className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* 32-Tick Board Coverage Meter */}
          <div
            aria-label={`Board Coverage: ${workspaceScore} out of 100`}
            className="mt-4 flex items-center gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"
          >
            <span className="shrink-0 text-[11.5px] font-medium text-[var(--text-secondary)]">
              Board Pulse
            </span>

            <div
              aria-hidden="true"
              className="flex flex-1 items-center justify-between gap-[2px]"
            >
              {Array.from({ length: TOTAL_TICK_BARS }, (_, i) => {
                const isLit = i < filledTicks;
                return (
                  <span
                    key={i}
                    className={`h-3.5 w-[2.5px] rounded-full transition-colors duration-200 ${
                      isLit
                        ? 'bg-[#4B8DF8] dark:bg-[#6CA6FF]'
                        : 'bg-black/12 dark:bg-white/15'
                    }`}
                  />
                );
              })}
            </div>

            <span className="shrink-0 text-xs font-semibold text-[var(--text-primary)] tabular-nums">
              {workspaceScore}
            </span>
          </div>

          {/* Top 3 Notice Rows */}
          <div className="mt-3 divide-y divide-[var(--border-subtle)]">
            {visibleNotices.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                No announcements published yet.
              </p>
            ) : (
              visibleNotices.map((notice) => {
                const authorName = notice.author.profile
                  ? `${notice.author.profile.firstName} ${notice.author.profile.lastName}`
                  : notice.author.email;
                const scopeLabel = notice.department?.name ?? 'Company-Wide';

                return (
                  <div
                    key={notice.id}
                    onClick={() => setSelectedNotice(notice)}
                    className="group flex cursor-pointer items-center justify-between gap-3 py-3 text-xs transition-colors hover:opacity-90"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                        <span className="tabular-nums">
                          {formatShortDate(notice.createdAt)}
                        </span>
                        <span>·</span>
                        <span className="truncate">{scopeLabel}</span>
                        {notice.isPinned && (
                          <>
                            <span>·</span>
                            <span className="font-semibold text-[var(--accent-blue)]">
                              Pinned
                            </span>
                          </>
                        )}
                      </div>
                      <p className="mt-0.5 truncate font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-blue)] transition-colors">
                        {notice.title}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-secondary)]">
                        {authorName}
                      </p>
                    </div>

                    {canPinAnnouncement && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTogglePin(notice);
                        }}
                        aria-label={
                          notice.isPinned ? 'Unpin notice' : 'Pin notice'
                        }
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          notice.isPinned
                            ? 'border-[var(--accent-blue)]/40 bg-[var(--accent-blue)]/10 text-[var(--accent-blue)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {notice.isPinned ? (
                          <PinOff className="h-3 w-3" />
                        ) : (
                          <Pin className="h-3 w-3" />
                        )}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Footer Action */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigate('/announcements')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:text-[var(--accent-blue)]"
          >
            <span>View all notices ({noticeList.length})</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* Notice Quick-View Sheet */}
      <Sheet
        open={Boolean(selectedNotice)}
        onOpenChange={(open) => {
          if (!open) setSelectedNotice(null);
        }}
      >
        <SheetContent
          side="right"
          className="flex w-full flex-col border-l border-[var(--border-card)] bg-[var(--bg-card)] p-0 text-[var(--text-primary)] sm:max-w-md"
        >
          {selectedNotice && (
            <>
              <SheetHeader className="border-b border-[var(--border-subtle)] px-5 py-4">
                <SheetTitle className="pr-6 font-display text-base font-semibold leading-snug">
                  {selectedNotice.title}
                </SheetTitle>
                <SheetDescription className="text-xs text-[var(--text-secondary)]">
                  {selectedNotice.department?.name ?? 'Company-Wide'} ·{' '}
                  {formatShortDate(selectedNotice.createdAt)}
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--text-primary)]">
                  {selectedNotice.content}
                </p>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    type="button"
                    onClick={() => {
                      const titleQuery = selectedNotice.title;
                      setSelectedNotice(null);
                      navigateWithDrilldown(navigate, {
                        route: '/announcements',
                        search: titleQuery,
                        label: 'Open in Notice Board',
                      });
                    }}
                    className="rounded-full bg-[var(--accent-blue)] text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
                  >
                    Open in Notice Board
                    <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Quick Post Announcement Dialog */}
      <Dialog open={composeOpen} onOpenChange={setComposeOpen}>
        <DialogContent className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 text-[var(--text-primary)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">
              Post Announcement
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--text-secondary)]">
              Publish a notice directly from the Overview dashboard.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handlePublish} className="space-y-3.5 pt-1">
            {formError && (
              <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                {formError}
              </p>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Headline
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Office Closed Friday Afternoon"
                className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Scope
              </label>
              <Select
                value={scopeDeptId}
                onValueChange={(v) => {
                  if (v) setScopeDeptId(v);
                }}
              >
                <SelectTrigger className="h-9 w-full rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 text-xs">
                  <SelectValue>
                    {scopeDeptId === 'company-wide'
                      ? 'Company-Wide'
                      : departments.find((d) => d.id === scopeDeptId)?.name ??
                        'Company-Wide'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] text-xs">
                  <SelectItem value="company-wide">Company-Wide</SelectItem>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Message
              </label>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share clear details for the team..."
                className="w-full rounded-xl border border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/50"
              />
            </div>

            {canPinAnnouncement && (
              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={pinOnCreate}
                  onChange={(e) => setPinOnCreate(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent-blue)]"
                />
                <span>Pin notice to top</span>
              </label>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setComposeOpen(false)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createAnnouncement.isPending}
                className="rounded-full bg-[var(--accent-blue)] text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
              >
                {createAnnouncement.isPending ? 'Publishing...' : 'Publish'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

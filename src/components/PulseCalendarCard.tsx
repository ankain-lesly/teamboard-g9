import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Megaphone,
  MessageSquarePlus,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import {
  buildCalendarMonthMeta,
  defaultSelectedDayForMonth,
  shiftMonthKey,
} from '@/lib/api/overview';
import {
  CalendarEventType,
  OverviewCalendarMonthPayload,
} from '@/lib/types';
import { navigateWithDrilldown } from '../utils/drilldownNavigation';

interface PulseCalendarCardProps {
  monthKey: string;
  onMonthKeyChange: (nextMonthKey: string) => void;
  selectedDay: number;
  onSelectDay: (day: number) => void;
  calendarData?: OverviewCalendarMonthPayload;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const EVENT_TYPE_META: Record<
  CalendarEventType,
  {
    label: string;
    dotClass: string;
    textClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  announcement: {
    label: 'Notice',
    dotClass: 'bg-[#4B8DF8]',
    textClass: 'text-[#2563EB] dark:text-[#6CA6FF]',
    icon: Megaphone,
  },
  document: {
    label: 'Upload',
    dotClass: 'bg-[#F97316]',
    textClass: 'text-[#C2410C] dark:text-[#FDBA74]',
    icon: FileText,
  },
  employee: {
    label: 'Team',
    dotClass: 'bg-[#22C55E]',
    textClass: 'text-[#15803D] dark:text-[#4ADE80]',
    icon: Users,
  },
  feedback: {
    label: 'Feedback',
    dotClass: 'bg-[#A855F7]',
    textClass: 'text-[#7E22CE] dark:text-[#C084FC]',
    icon: MessageSquarePlus,
  },
};

export function toCalendarDateKey(monthKey: string, day: number): string {
  return `${monthKey}-${String(day).padStart(2, '0')}`;
}

export function PulseCalendarCard({
  monthKey,
  onMonthKeyChange,
  selectedDay,
  onSelectDay,
  calendarData,
  isLoading = false,
  isError = false,
  onRetry,
}: PulseCalendarCardProps) {
  const navigate = useNavigate();
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);

  const month = calendarData?.month ?? buildCalendarMonthMeta(monthKey);
  const eventsByDate = calendarData?.eventsByDate ?? {};

  const selectedDateKey = toCalendarDateKey(month.key, selectedDay);
  const selectedDayEvents = eventsByDate[selectedDateKey] ?? [];
  const selectedDateFormatted = new Date(
    `${selectedDateKey}T12:00:00`
  ).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const leadingCells = Array.from(
    { length: month.leadingEmptyCount },
    (_, i) => `lead-${i}`
  );
  const dayNumbers = Array.from(
    { length: month.daysInMonth },
    (_, i) => i + 1
  );
  const trailingCells = Array.from(
    { length: month.trailingEmptyCount },
    (_, i) => `trail-${i}`
  );

  // Count distinct event types for summary subtitle
  const summaryParts: string[] = [];
  (['announcement', 'document', 'employee', 'feedback'] as CalendarEventType[]).forEach(
    (t) => {
      const count = selectedDayEvents.filter((e) => e.type === t).length;
      if (count > 0) {
        summaryParts.push(`${count} ${EVENT_TYPE_META[t].label.toLowerCase()}`);
      }
    }
  );

  function handleStepMonth(delta: -1 | 1) {
    const nextMonth = shiftMonthKey(monthKey, delta);
    onMonthKeyChange(nextMonth);
    onSelectDay(defaultSelectedDayForMonth(nextMonth));
  }

  return (
    <>
      <section
        aria-labelledby="pulse-calendar-heading"
        className="flex flex-col justify-between rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 transition-colors duration-200"
      >
        <div>
          {/* Month Switcher Header */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleStepMonth(-1)}
              aria-label="Previous month"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-card)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <h2
              id="pulse-calendar-heading"
              className="text-sm font-medium text-[var(--text-primary)] whitespace-nowrap"
            >
              {month.label}
            </h2>

            <button
              type="button"
              onClick={() => handleStepMonth(1)}
              aria-label="Next month"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-card)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Weekday Labels */}
          <div
            aria-hidden="true"
            className="mt-3.5 grid grid-cols-7 gap-1.5 text-center"
          >
            {WEEKDAYS.map((day, idx) => (
              <span
                key={`${day}-${idx}`}
                className="py-0.5 text-[11px] font-medium text-[var(--text-muted)]"
              >
                {day}
              </span>
            ))}
          </div>

          {/* Calendar Grid */}
          {isLoading ? (
            <div
              aria-label={`Loading events for ${month.label}`}
              className="mt-1 grid grid-cols-7 gap-1.5"
            >
              {leadingCells.map((id) => (
                <div
                  key={id}
                  aria-hidden="true"
                  className="diagonal-hatch aspect-square rounded-[9px] border border-[var(--border-subtle)] opacity-60"
                />
              ))}
              {dayNumbers.map((day) => (
                <Skeleton
                  key={day}
                  className="aspect-square w-full rounded-[9px]"
                />
              ))}
              {trailingCells.map((id) => (
                <div
                  key={id}
                  aria-hidden="true"
                  className="diagonal-hatch aspect-square rounded-[9px] border border-[var(--border-subtle)] opacity-60"
                />
              ))}
            </div>
          ) : isError ? (
            <div className="mt-2 flex min-h-[196px] flex-col items-center justify-center gap-2 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-center">
              <p className="text-xs font-medium text-[var(--text-primary)]">
                Could not load {month.label}
              </p>
              {onRetry && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onRetry}
                  className="h-7 rounded-full text-xs"
                >
                  Retry
                </Button>
              )}
            </div>
          ) : (
            <div
              role="grid"
              aria-label={`Workspace events for ${month.label}`}
              className="mt-1 grid grid-cols-7 gap-1.5"
            >
              {leadingCells.map((id) => (
                <div
                  key={id}
                  aria-hidden="true"
                  className="diagonal-hatch aspect-square rounded-[9px] border border-[var(--border-subtle)] opacity-85"
                />
              ))}

              {dayNumbers.map((day) => {
                const isSelected = day === selectedDay;
                const dateKey = toCalendarDateKey(month.key, day);
                const dayEvents = eventsByDate[dateKey] ?? [];
                const uniqueTypes = Array.from(
                  new Set(dayEvents.map((e) => e.type))
                ).slice(0, 4);

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => {
                      onSelectDay(day);
                      if (dayEvents.length > 0) {
                        setDetailSheetOpen(true);
                      }
                    }}
                    aria-label={`${month.label} day ${day}${
                      dayEvents.length > 0
                        ? `, ${dayEvents.length} events`
                        : ', no events'
                    }`}
                    aria-pressed={isSelected}
                    className={`relative flex aspect-square flex-col items-center justify-center rounded-[9px] border text-xs font-medium tabular-nums transition-colors duration-150 ${
                      isSelected
                        ? 'border-[#4B8DF8] dark:border-[#6CA6FF] bg-[#4B8DF8] dark:bg-[#6CA6FF] text-white font-semibold shadow-sm'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-blue)]/60'
                    }`}
                  >
                    <span>{day}</span>
                    {uniqueTypes.length > 0 && (
                      <span
                        aria-hidden="true"
                        className="mt-0.5 flex items-center gap-[3px]"
                      >
                        {uniqueTypes.map((type) => (
                          <span
                            key={type}
                            className={`h-1 w-1 rounded-full ${
                              isSelected
                                ? 'bg-white'
                                : EVENT_TYPE_META[type].dotClass
                            }`}
                          />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}

              {trailingCells.map((id) => (
                <div
                  key={id}
                  aria-hidden="true"
                  className="diagonal-hatch aspect-square rounded-[9px] border border-[var(--border-subtle)] opacity-85"
                />
              ))}
            </div>
          )}

          {/* Color Key Legend */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10.5px] text-[var(--text-muted)]">
            {(['announcement', 'document', 'employee', 'feedback'] as CalendarEventType[]).map(
              (type) => (
                <span key={type} className="inline-flex items-center gap-1">
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${EVENT_TYPE_META[type].dotClass}`}
                  />
                  <span>{EVENT_TYPE_META[type].label}</span>
                </span>
              )
            )}
          </div>
        </div>

        {/* Embedded Daily Activity Block */}
        {isLoading ? (
          <div className="mt-3.5 flex w-full items-center justify-between gap-3 rounded-[18px] border border-[var(--border-card)] bg-[var(--bg-elevated)] p-3.5">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <Skeleton className="h-10 w-10 shrink-0 rounded-[12px]" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-28 rounded" />
                <Skeleton className="h-3 w-40 rounded" />
              </div>
            </div>
            <Skeleton className="h-4 w-4 shrink-0 rounded" />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setDetailSheetOpen(true)}
            className="mt-3.5 flex w-full items-center justify-between gap-3 rounded-[18px] border border-[var(--border-card)] bg-[var(--bg-elevated)] p-3.5 text-left transition-colors hover:border-[var(--accent-blue)]/60"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--border-card)] bg-[var(--bg-card)] text-[var(--text-primary)]">
                <CalendarDays className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
                  {selectedDayEvents.length}{' '}
                  {selectedDayEvents.length === 1 ? 'event' : 'events'} ·{' '}
                  {month.label.split(' ')[0]} {selectedDay}
                </p>
                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                  {summaryParts.length > 0
                    ? summaryParts.join(' · ')
                    : 'No logged activity on this day'}
                </p>
              </div>
            </div>

            <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
          </button>
        )}
      </section>

      {/* Day Activity Detail Slide-Over Sheet */}
      <Sheet open={detailSheetOpen} onOpenChange={setDetailSheetOpen}>
        <SheetContent
          side="right"
          className="flex w-full flex-col border-l border-[var(--border-card)] bg-[var(--bg-card)] p-0 text-[var(--text-primary)] sm:max-w-md"
        >
          <SheetHeader className="border-b border-[var(--border-subtle)] px-5 py-4">
            <SheetTitle className="font-display text-base font-semibold">
              Activity on {selectedDateFormatted}
            </SheetTitle>
            <SheetDescription className="text-xs text-[var(--text-secondary)] tabular-nums">
              {selectedDayEvents.length}{' '}
              {selectedDayEvents.length === 1 ? 'record' : 'records'} across
              TeamBoard modules
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-2.5 overflow-y-auto px-5 py-4">
            {selectedDayEvents.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 text-center">
                <CalendarDays className="mx-auto h-7 w-7 text-[var(--text-muted)]" />
                <p className="mt-2.5 text-xs font-medium text-[var(--text-primary)]">
                  No events logged on {selectedDateFormatted}
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  Select any date with colored dots on the calendar to inspect
                  announcements, uploads, team updates, or feedback.
                </p>
              </div>
            ) : (
              selectedDayEvents.map((ev) => {
                const meta = EVENT_TYPE_META[ev.type];
                const Icon = meta.icon;
                return (
                  <div
                    key={ev.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${meta.textClass}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
                        />
                        <Icon className="h-3.5 w-3.5" />
                        <span>{ev.typeLabel}</span>
                      </span>
                      <span className="text-[10.5px] text-[var(--text-muted)] tabular-nums">
                        {new Date(ev.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <h3 className="mt-1.5 font-display text-xs font-semibold text-[var(--text-primary)]">
                      {ev.title}
                    </h3>
                    <p className="mt-0.5 text-[11.5px] text-[var(--text-secondary)]">
                      {ev.subtitle}
                    </p>

                    <div className="mt-2.5 flex justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setDetailSheetOpen(false);
                          navigateWithDrilldown(navigate, ev.drilldown);
                        }}
                        className="h-7 rounded-full border-[var(--border-card)] bg-[var(--bg-card)] px-3 text-[11px]"
                      >
                        {ev.drilldown.label}
                        <ArrowUpRight className="ml-1 h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

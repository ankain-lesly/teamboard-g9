import React from 'react';
import { BarChart2, ChevronLeft, ChevronRight } from 'lucide-react';
import { CALENDAR_MONTHS } from '../data/dashboardData';
import { CalendarDayMetric } from '../types/dashboard';

interface CalendarCardProps {
  monthIndex: number;
  onMonthIndexChange: (index: number) => void;
  selectedDay: number;
  onSelectDay: (day: number) => void;
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function getDayMetric(
  monthIndex: number,
  day: number
): CalendarDayMetric {
  const month = CALENDAR_MONTHS[monthIndex] ?? CALENDAR_MONTHS[1];
  const explicit = month.dailyMetrics[day];
  if (explicit) return explicit;

  // Deterministic realistic daily figure for unpinned calendar dates
  const baseAmount = 940 + ((day * 137 + monthIndex * 89) % 920);
  const delta = (4.2 + ((day * 1.7) % 11.4)).toFixed(1);
  return {
    day,
    amountFormatted: `$${baseAmount.toLocaleString()}`,
    deltaPercent: `${delta}%`,
    isPositive: true,
  };
}

export function CalendarCard({
  monthIndex,
  onMonthIndexChange,
  selectedDay,
  onSelectDay,
}: CalendarCardProps) {
  const month = CALENDAR_MONTHS[monthIndex] ?? CALENDAR_MONTHS[1];
  const canGoPrev = monthIndex > 0;
  const canGoNext = monthIndex < CALENDAR_MONTHS.length - 1;

  const activeMetric = getDayMetric(monthIndex, selectedDay);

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

  return (
    <section
      aria-labelledby="calendar-heading"
      className="flex flex-col justify-between rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 transition-colors duration-200"
    >
      <div>
        {/* Month Switcher Header */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={() => {
              const nextIdx = monthIndex - 1;
              onMonthIndexChange(nextIdx);
              onSelectDay(CALENDAR_MONTHS[nextIdx].defaultSelectedDay);
            }}
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-card)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <h2
            id="calendar-heading"
            className="text-sm font-medium text-[var(--text-primary)] whitespace-nowrap"
          >
            {month.label}
          </h2>

          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => {
              const nextIdx = monthIndex + 1;
              onMonthIndexChange(nextIdx);
              onSelectDay(CALENDAR_MONTHS[nextIdx].defaultSelectedDay);
            }}
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-card)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Weekday Labels */}
        <div
          aria-hidden="true"
          className="mt-4 grid grid-cols-7 gap-1.5 text-center"
        >
          {WEEKDAYS.map((day, idx) => (
            <span
              key={`${day}-${idx}`}
              className="py-1 text-[11px] font-medium text-[var(--text-muted)]"
            >
              {day}
            </span>
          ))}
        </div>

        {/* Calendar Grid */}
        <div
          role="grid"
          aria-label={`Calendar for ${month.label}`}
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
            return (
              <button
                key={day}
                type="button"
                onClick={() => onSelectDay(day)}
                aria-label={`${month.label} day ${day}`}
                aria-pressed={isSelected}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-[9px] border text-xs font-medium tabular-nums transition-colors duration-150 ${
                  isSelected
                    ? 'border-[#4B8DF8] dark:border-[#6CA6FF] bg-[#4B8DF8] dark:bg-[#6CA6FF] text-white font-semibold shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-blue)]/60'
                }`}
              >
                <span>{day}</span>
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="mt-0.5 h-1 w-1 rounded-full bg-white"
                  />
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
      </div>

      {/* Embedded Daily Stat Block */}
      <div className="mt-4 flex items-center justify-between gap-3 rounded-[18px] border border-[var(--border-card)] bg-[var(--bg-elevated)] p-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] border border-[var(--border-card)] bg-[var(--bg-card)] text-[var(--text-primary)]">
            <BarChart2 className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </div>
          <span className="text-fluid-kpi-sm font-medium tracking-tight text-[var(--text-primary)] tabular-nums">
            {activeMetric.amountFormatted}
          </span>
        </div>

        <span className="self-start pt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#16A34A] dark:text-[#2ECC71] tabular-nums whitespace-nowrap">
          <span aria-hidden="true" className="text-[9px]">
            ▲
          </span>
          {activeMetric.deltaPercent}
        </span>
      </div>
    </section>
  );
}

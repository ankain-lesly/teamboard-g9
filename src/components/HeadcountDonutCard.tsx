import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Info, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import {
  HeadcountDonutMode,
  HeadcountDonutSeries,
} from '@/lib/types';
import { ThemeMode } from '../types/dashboard';
import { navigateWithDrilldown } from '../utils/drilldownNavigation';

interface HeadcountDonutCardProps {
  mode: HeadcountDonutMode;
  onModeChange: (mode: HeadcountDonutMode) => void;
  donutByMode?: Record<HeadcountDonutMode, HeadcountDonutSeries>;
  theme: ThemeMode;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

const MODES: HeadcountDonutMode[] = ['By Department', 'By Role'];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M',
    start.x,
    start.y,
    'A',
    r,
    r,
    0,
    largeArcFlag,
    0,
    end.x,
    end.y,
  ].join(' ');
}

export function HeadcountDonutCard({
  mode,
  onModeChange,
  donutByMode,
  theme,
  isLoading = false,
  isError = false,
  onRetry,
}: HeadcountDonutCardProps) {
  const navigate = useNavigate();
  const series = donutByMode?.[mode];
  const [hoveredSliceId, setHoveredSliceId] = useState<string | null>(null);

  const activeSliceId = hoveredSliceId ?? series?.defaultActiveSliceId ?? '';
  const activeSlice = series
    ? series.slices.find((s) => s.id === activeSliceId) ?? series.slices[0]
    : undefined;

  const orderedArcs = useMemo(() => {
    if (!series) return [];
    const nonZero = series.slices.filter((s) => s.count > 0);
    const items = nonZero.length > 0 ? nonZero : series.slices;
    const gapAngle = items.length > 1 ? 15 : 0;
    const totalAvailable = 360 - items.length * gapAngle;
    let cursor = -12;

    return items.map((slice) => {
      const pct = Math.max(8, slice.percentage);
      const sumPct = items.reduce((a, b) => a + Math.max(8, b.percentage), 0);
      const span = Math.max(12, (pct / Math.max(1, sumPct)) * totalAvailable);
      const startAngle = cursor;
      const endAngle = cursor + span;
      const midAngle = (startAngle + endAngle) / 2;
      cursor = endAngle + gapAngle;
      return {
        ...slice,
        startAngle,
        endAngle,
        midAngle,
      };
    });
  }, [series]);

  const activeArc =
    orderedArcs.find((a) => a.id === activeSlice?.id) ?? orderedArcs[0];
  const tooltipPoint = activeArc
    ? polarToCartesian(90, 90, 68, activeArc.midAngle)
    : { x: 90, y: 24 };
  const tooltipLeftPct = Math.min(
    72,
    Math.max(14, (tooltipPoint.x / 180) * 100)
  );
  const tooltipTopPct = Math.min(
    76,
    Math.max(4, (tooltipPoint.y / 180) * 100)
  );

  if (isLoading) {
    return (
      <section
        aria-label="Loading Headcount Breakdown"
        className="flex flex-col justify-between rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5"
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-6 w-28 rounded-lg" />
            <Skeleton className="h-8 w-32 rounded-full" />
          </div>

          <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex h-[176px] w-[176px] shrink-0 items-center justify-center">
              <div className="h-[154px] w-[154px] rounded-full border-[18px] border-[var(--bg-elevated)] animate-pulse" />
              <div className="absolute flex flex-col items-center gap-1">
                <Skeleton className="h-6 w-10 rounded" />
                <Skeleton className="h-3 w-16 rounded" />
              </div>
            </div>

            <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[142px]">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 px-2 py-1">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-2 w-2 rounded-full" />
                    <Skeleton className="h-3 w-20 rounded" />
                  </div>
                  <Skeleton className="h-3 w-4 rounded" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <Skeleton className="mt-4 h-[52px] w-full rounded-[16px]" />
      </section>
    );
  }

  if (isError || !series) {
    return (
      <section
        aria-label="Headcount Breakdown Error"
        className="flex min-h-[296px] flex-col items-center justify-center gap-3 rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 text-center"
      >
        <p className="text-sm font-medium text-[var(--text-primary)]">
          Unable to load headcount breakdown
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
    <section
      aria-labelledby="headcount-heading"
      className="flex flex-col justify-between rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 transition-colors duration-200"
    >
      <div>
        {/* Header with Mode Dropdown */}
        <div className="flex items-center justify-between gap-2">
          <h2
            id="headcount-heading"
            className="text-fluid-card-title font-medium text-[var(--text-primary)]"
          >
            Headcount
          </h2>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-blue)]/60"
                />
              }
            >
              <span>{mode}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              sideOffset={6}
              className="w-40 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-1.5 text-[var(--text-primary)] shadow-xl"
            >
              <DropdownMenuRadioGroup
                value={mode}
                onValueChange={(value) => {
                  onModeChange(value as HeadcountDonutMode);
                  setHoveredSliceId(null);
                }}
              >
                {MODES.map((item) => (
                  <DropdownMenuRadioItem
                    key={item}
                    value={item}
                    className="rounded-xl py-1.5 pl-2.5 text-xs font-medium"
                  >
                    {item}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Segmented Donut + Interactive Legend */}
        <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex h-[176px] w-[176px] shrink-0 items-center justify-center">
            <svg
              viewBox="0 0 180 180"
              className="h-full w-full overflow-visible"
              role="img"
              aria-label={`Headcount breakdown totaling ${series.totalNumeric}`}
            >
              {orderedArcs.map((arc) => {
                const isActive = arc.id === activeSlice?.id;
                const strokeColor =
                  theme === 'dark' ? arc.colorDark : arc.colorLight;

                return (
                  <path
                    key={arc.id}
                    d={describeArc(90, 90, 68, arc.startAngle, arc.endAngle)}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isActive ? 22 : 19}
                    strokeLinecap="round"
                    tabIndex={0}
                    role="button"
                    aria-label={`${arc.label}: ${arc.count} (${arc.percentage}%) — click to filter directory`}
                    onMouseEnter={() => setHoveredSliceId(arc.id)}
                    onMouseLeave={() => setHoveredSliceId(null)}
                    onFocus={() => setHoveredSliceId(arc.id)}
                    onBlur={() => setHoveredSliceId(null)}
                    onClick={() =>
                      navigateWithDrilldown(navigate, arc.drilldown)
                    }
                    className="cursor-pointer transition-all duration-200 focus:outline-none"
                    style={{
                      opacity: hoveredSliceId && !isActive ? 0.55 : 1,
                    }}
                  />
                );
              })}
            </svg>

            {/* Center Metric */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
                {series.totalNumeric}
              </span>
              <span className="mt-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                {series.totalLabel}
              </span>
            </div>

            {/* Interactive Floating Tooltip */}
            {activeSlice && (
              <div
                aria-live="polite"
                style={{
                  left: `${tooltipLeftPct}%`,
                  top: `${Math.max(2, tooltipTopPct - 18)}%`,
                }}
                className="pointer-events-none absolute z-20 -translate-x-1/2 rounded-xl border border-[var(--border-card)] bg-[#232327] dark:bg-[#242429] px-2.5 py-1.5 text-[11px] leading-tight text-white shadow-lg transition-all duration-150"
              >
                <div className="flex items-center gap-1.5 font-semibold tabular-nums whitespace-nowrap">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor:
                        theme === 'dark'
                          ? activeSlice.colorDark
                          : activeSlice.colorLight,
                    }}
                  />
                  <span>
                    {activeSlice.count}{' '}
                    {activeSlice.count === 1 ? 'member' : 'members'}
                  </span>
                </div>
                <div className="pl-3 text-[10px] text-white/75 tabular-nums">
                  ({activeSlice.percentage}%)
                </div>
              </div>
            )}
          </div>

          {/* Interactive Legend with Drilldown */}
          <ul className="flex w-full flex-col gap-1.5 sm:w-auto sm:min-w-[142px]">
            {series.slices.map((slice) => {
              const isActive = slice.id === activeSlice?.id;
              const dotColor =
                theme === 'dark' ? slice.colorDark : slice.colorLight;
              return (
                <li key={slice.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredSliceId(slice.id)}
                    onMouseLeave={() => setHoveredSliceId(null)}
                    onFocus={() => setHoveredSliceId(slice.id)}
                    onBlur={() => setHoveredSliceId(null)}
                    onClick={() =>
                      navigateWithDrilldown(navigate, slice.drilldown)
                    }
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-xs transition-colors ${
                      isActive
                        ? 'bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: dotColor }}
                      />
                      <span className="truncate">{slice.label}</span>
                    </span>
                    <span className="shrink-0 text-[11px] text-[var(--text-muted)] tabular-nums">
                      {slice.count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Bottom Insight + Directory Link */}
      <div className="mt-4 flex items-center justify-between gap-2.5 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
        <div className="flex items-start gap-2 min-w-0">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-secondary)]"
            aria-hidden="true"
          />
          <p className="text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
            {series.insight}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/departments')}
          aria-label="Open Departments overview"
          className="shrink-0 rounded-full p-1 text-[var(--text-secondary)] hover:text-[var(--accent-blue)]"
        >
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
}

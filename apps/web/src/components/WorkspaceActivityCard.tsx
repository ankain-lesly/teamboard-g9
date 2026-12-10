import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  OverviewChartMode,
  OverviewChartSeries,
} from '@/lib/types';
import { navigateWithDrilldown } from '../utils/drilldownNavigation';

interface WorkspaceActivityCardProps {
  mode: OverviewChartMode;
  onModeChange: (mode: OverviewChartMode) => void;
  seriesByMode?: Record<OverviewChartMode, OverviewChartSeries>;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

const SKELETON_BAR_HEIGHTS = [42, 58, 48, 72, 64, 52, 86, 68];

const CHART_MODES: OverviewChartMode[] = [
  'Activity',
  'Departments',
  'Storage',
];

function formatYAxisTick(tick: number, mode: OverviewChartMode): string {
  if (mode === 'Storage') {
    if (tick >= 1000) return `${(tick / 1000).toFixed(1)}M`;
    return `${tick}K`;
  }
  return String(tick);
}

export function WorkspaceActivityCard({
  mode,
  onModeChange,
  seriesByMode,
  isLoading = false,
  isError = false,
  onRetry,
}: WorkspaceActivityCardProps) {
  const navigate = useNavigate();
  const series = seriesByMode?.[mode];

  const defaultBarId = useMemo(() => {
    if (!series) return '';
    return (
      series.bars.find((b) => b.isDefaultHighlighted)?.id ??
      series.bars[0]?.id ??
      ''
    );
  }, [series]);

  const [selectedBarByMode, setSelectedBarByMode] = useState<
    Partial<Record<OverviewChartMode, string>>
  >({});
  const [showAverageLine, setShowAverageLine] = useState(false);

  const activeBarId = selectedBarByMode[mode] ?? defaultBarId;
  const activeBar = series
    ? series.bars.find((b) => b.id === activeBarId) ?? series.bars[0]
    : undefined;

  const averageValue = useMemo(() => {
    if (!series || series.bars.length === 0) return 0;
    const sum = series.bars.reduce((acc, b) => acc + b.value, 0);
    return Math.round(sum / series.bars.length);
  }, [series]);

  const maxScale = series?.maxScale ?? 1;
  const averagePercentFromBottom = Math.min(
    94,
    Math.max(10, (averageValue / Math.max(1, maxScale)) * 100)
  );

  const yTicksDescending = useMemo(
    () => (series ? [...series.yTicks].reverse() : []),
    [series]
  );

  if (isLoading) {
    return (
      <section
        aria-label="Loading Workspace Activity"
        className="flex flex-col justify-between rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 sm:p-6"
      >
        <div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Skeleton className="h-6 w-40 rounded-lg" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-8 w-52 rounded-full" />
              <Skeleton className="h-8 w-8 rounded-full" />
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-8 w-28 rounded-lg" />
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-4 w-44 rounded-md" />
            </div>
            <Skeleton className="h-4 w-28 rounded-md" />
          </div>
        </div>

        <div className="mt-6 flex items-stretch gap-3 sm:gap-4">
          <div className="flex flex-col justify-between pb-6 pt-1">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-3 w-6 rounded" />
            ))}
          </div>
          <div className="flex h-[210px] flex-1 items-end justify-between gap-2 sm:gap-2.5 pb-6">
            {SKELETON_BAR_HEIGHTS.map((height, idx) => (
              <div
                key={idx}
                className="relative flex h-full flex-1 flex-col items-center justify-end"
              >
                <Skeleton
                  style={{ height: `${height}%` }}
                  className="w-full max-w-[48px] rounded-[14px]"
                />
                <Skeleton className="absolute bottom-0 h-3 w-10 rounded" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (isError || !series) {
    return (
      <section
        aria-label="Workspace Activity Error"
        className="flex min-h-[348px] flex-col items-center justify-center gap-3 rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-6 text-center"
      >
        <p className="text-sm font-medium text-[var(--text-primary)]">
          Unable to load workspace activity
        </p>
        <p className="text-xs text-[var(--text-secondary)]">
          Try refreshing this card without reloading the dashboard.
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
      aria-labelledby="workspace-activity-heading"
      className="flex flex-col justify-between rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 sm:p-6 transition-colors duration-200"
    >
      {/* Top Header & Mode Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2
          id="workspace-activity-heading"
          className="text-fluid-card-title font-medium text-[var(--text-primary)]"
        >
          {series.title}
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Overview chart breakdown"
            className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1"
          >
            {CHART_MODES.map((tab) => {
              const isSelected = tab === mode;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onModeChange(tab)}
                  className={`whitespace-nowrap shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors duration-150 ${
                    isSelected
                      ? 'bg-[#111318] text-white dark:bg-white dark:text-[#111215] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowAverageLine((prev) => !prev)}
            aria-pressed={showAverageLine}
            aria-label={
              showAverageLine
                ? 'Hide average benchmark line'
                : 'Show average benchmark line'
            }
            title={`Average: ${
              mode === 'Storage'
                ? `${averageValue} KB`
                : `${averageValue} ${series.unitSuffix}`
            }`}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 ${
              showAverageLine
                ? 'border-[var(--accent-blue)] bg-[var(--accent-blue)]/15 text-[var(--accent-blue)]'
                : 'border-[var(--border-card)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Row + Active Bar Drilldown */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="text-fluid-kpi font-medium tracking-tight text-[var(--text-primary)] tabular-nums">
            {series.totalFormatted}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#168A47] dark:bg-[#2ECC71] px-2 py-0.5 text-[11px] font-semibold text-white dark:text-[#042411] tabular-nums">
            {series.deltaPercent}
          </span>
          <span className="text-fluid-xs text-[var(--text-secondary)] tabular-nums">
            {series.comparisonText}
          </span>
        </div>

        {activeBar && (
          <button
            type="button"
            onClick={() => navigateWithDrilldown(navigate, activeBar.drilldown)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-blue)] hover:underline whitespace-nowrap shrink-0"
          >
            <span>{activeBar.metaText}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Hatched Capsule Bar Chart */}
      <div className="mt-6 flex items-stretch gap-3 sm:gap-4">
        <div
          aria-hidden="true"
          className="flex flex-col justify-between pb-6 pt-1 text-right text-[11px] font-medium text-[var(--text-muted)] tabular-nums select-none"
        >
          {yTicksDescending.map((tick) => (
            <span key={tick} className="leading-none">
              {formatYAxisTick(tick, mode)}
            </span>
          ))}
        </div>

        <div className="relative flex-1 overflow-x-auto pb-1">
          <div className="relative flex h-[210px] min-w-[420px] items-end justify-between gap-2 sm:gap-2.5 pb-6">
            {showAverageLine && (
              <div
                aria-hidden="true"
                style={{
                  bottom: `calc(24px + ${averagePercentFromBottom}% * 0.88)`,
                }}
                className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
              >
                <div className="w-full border-t border-dashed border-[var(--accent-blue)]/70" />
                <span className="ml-2 shrink-0 rounded-md border border-[var(--border-card)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-blue)] tabular-nums">
                  Avg {mode === 'Storage' ? `${averageValue}K` : averageValue}
                </span>
              </div>
            )}

            {series.bars.map((bar) => {
              const isSelected = bar.id === activeBar?.id;
              const heightPercent = Math.max(
                22,
                Math.min(
                  100,
                  Math.round(
                    (bar.value / Math.max(1, series.maxScale)) * 100
                  )
                )
              );

              return (
                <div
                  key={bar.id}
                  className="relative flex h-full flex-1 flex-col items-center justify-end"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedBarByMode((prev) => ({
                        ...prev,
                        [mode]: bar.id,
                      }))
                    }
                    onDoubleClick={() =>
                      navigateWithDrilldown(navigate, bar.drilldown)
                    }
                    aria-pressed={isSelected}
                    aria-label={`${bar.label}: ${bar.metaText}`}
                    style={{ height: `${heightPercent}%` }}
                    className={`group relative flex w-full max-w-[48px] flex-col items-center justify-between rounded-[14px] p-1.5 transition-all duration-200 ${
                      isSelected
                        ? 'bg-[#4B8DF8] dark:bg-[#6CA6FF] text-white shadow-[0_8px_24px_-6px_rgba(108,166,255,0.45)]'
                        : 'diagonal-hatch border border-[var(--border-card)] text-[var(--text-secondary)] hover:border-[var(--accent-blue)]/60'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <span className="inline-flex w-full items-center justify-center rounded-full bg-white/25 py-0.5 text-[9.5px] font-semibold text-white tabular-nums">
                          {bar.deltaPercent}
                        </span>
                        <span className="pb-1 text-[10px] font-semibold tracking-tight text-white tabular-nums">
                          {bar.displayValue}
                        </span>
                      </>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="mt-1 h-[2.5px] w-4 rounded-full bg-slate-500/50 dark:bg-white/80 transition-opacity group-hover:opacity-100"
                      />
                    )}
                  </button>

                  <span
                    className={`absolute bottom-0 text-[11px] font-medium transition-colors ${
                      isSelected
                        ? 'font-semibold text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

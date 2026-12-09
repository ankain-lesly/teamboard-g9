import React, { useMemo, useState } from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SPENDING_DATASETS } from '../data/dashboardData';
import { SpendingTimeframe, ThemeMode } from '../types/dashboard';

interface SpendingCardProps {
  timeframe: SpendingTimeframe;
  onTimeframeChange: (timeframe: SpendingTimeframe) => void;
  theme: ThemeMode;
  searchQuery: string;
}

const TIMEFRAMES: SpendingTimeframe[] = [
  'Last 30 Days',
  'Last 90 Days',
  'This Year',
];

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

export function SpendingCard({
  timeframe,
  onTimeframeChange,
  theme,
  searchQuery,
}: SpendingCardProps) {
  const dataset = SPENDING_DATASETS[timeframe];
  const [hoveredCategoryId, setHoveredCategoryId] = useState<string | null>(
    null
  );

  const searchMatchedCategory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    return (
      dataset.categories.find((c) => c.label.toLowerCase().includes(q))?.id ??
      null
    );
  }, [dataset.categories, searchQuery]);

  const activeCategoryId =
    hoveredCategoryId ??
    searchMatchedCategory ??
    dataset.defaultActiveCategoryId;

  const activeCategory =
    dataset.categories.find((c) => c.id === activeCategoryId) ??
    dataset.categories[0];

  const orderedArcs = useMemo(() => {
    const visualOrderIds = [
      'rewards',
      'internet',
      'other',
      'activity',
      'meals',
      'office',
    ];
    const ordered = visualOrderIds
      .map((id) => dataset.categories.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));

    const gapAngle = 15;
    const totalAvailable = 360 - ordered.length * gapAngle;
    let cursor = -12;

    return ordered.map((cat) => {
      const span = Math.max(10, (cat.percentage / 100) * totalAvailable);
      const startAngle = cursor;
      const endAngle = cursor + span;
      const midAngle = (startAngle + endAngle) / 2;
      cursor = endAngle + gapAngle;
      return {
        ...cat,
        startAngle,
        endAngle,
        midAngle,
      };
    });
  }, [dataset.categories]);

  const activeArc =
    orderedArcs.find((a) => a.id === activeCategory.id) ?? orderedArcs[0];
  const tooltipPoint = polarToCartesian(90, 90, 68, activeArc.midAngle);
  const tooltipLeftPct = Math.min(72, Math.max(12, (tooltipPoint.x / 180) * 100));
  const tooltipTopPct = Math.min(76, Math.max(4, (tooltipPoint.y / 180) * 100));

  return (
    <section
      aria-labelledby="spending-heading"
      className="flex flex-col justify-between rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 transition-colors duration-200"
    >
      <div>
        {/* Header with Base UI DropdownMenu */}
        <div className="flex items-center justify-between gap-2">
          <h2
            id="spending-heading"
            className="text-fluid-card-title font-medium text-[var(--text-primary)]"
          >
            Spending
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
              <span>{timeframe}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              sideOffset={6}
              className="w-36 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-1.5 text-[var(--text-primary)] shadow-xl"
            >
              <DropdownMenuRadioGroup
                value={timeframe}
                onValueChange={(value) => {
                  onTimeframeChange(value as SpendingTimeframe);
                  setHoveredCategoryId(null);
                }}
              >
                {TIMEFRAMES.map((item) => (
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
              aria-label={`Spending breakdown totaling ${dataset.totalFormatted}`}
            >
              {orderedArcs.map((arc) => {
                const isActive = arc.id === activeCategory.id;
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
                    aria-label={`${arc.label}: $${arc.amount.toLocaleString()} (${arc.percentage}%)`}
                    onMouseEnter={() => setHoveredCategoryId(arc.id)}
                    onMouseLeave={() => setHoveredCategoryId(null)}
                    onFocus={() => setHoveredCategoryId(arc.id)}
                    onBlur={() => setHoveredCategoryId(null)}
                    onClick={() => setHoveredCategoryId(arc.id)}
                    className="cursor-pointer transition-all duration-200 focus:outline-none"
                    style={{
                      opacity: hoveredCategoryId && !isActive ? 0.55 : 1,
                    }}
                  />
                );
              })}
            </svg>

            {/* Center Metric */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
                {dataset.totalFormatted}
              </span>
              <span className="mt-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                Total
              </span>
            </div>

            {/* Interactive Floating Tooltip */}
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
                        ? activeCategory.colorDark
                        : activeCategory.colorLight,
                  }}
                />
                <span>${activeCategory.amount.toLocaleString()}</span>
              </div>
              <div className="pl-3 text-[10px] text-white/75 tabular-nums">
                ({activeCategory.percentage}%)
              </div>
            </div>
          </div>

          {/* Interactive Legend */}
          <ul className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[138px]">
            {dataset.categories.map((cat) => {
              const isActive = cat.id === activeCategory.id;
              const dotColor =
                theme === 'dark' ? cat.colorDark : cat.colorLight;
              return (
                <li key={cat.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredCategoryId(cat.id)}
                    onMouseLeave={() => setHoveredCategoryId(null)}
                    onFocus={() => setHoveredCategoryId(cat.id)}
                    onBlur={() => setHoveredCategoryId(null)}
                    onClick={() => setHoveredCategoryId(cat.id)}
                    className={`flex w-full items-center gap-2 rounded-lg px-1.5 py-0.5 text-left text-xs transition-colors ${
                      isActive
                        ? 'text-[var(--text-primary)] font-medium bg-[var(--bg-elevated)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: dotColor }}
                    />
                    <span className="truncate">{cat.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Bottom Insight */}
      <div className="mt-4 flex items-start gap-2.5 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-secondary)]"
          aria-hidden="true"
        />
        <p className="text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
          {dataset.insight}
        </p>
      </div>
    </section>
  );
}

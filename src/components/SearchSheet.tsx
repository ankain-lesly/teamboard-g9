import React, { useMemo } from 'react';
import {
  FileText,
  PieChart,
  Search,
  TrendingUp,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { REVENUE_DATASETS, SPENDING_DATASETS } from '../data/dashboardData';
import {
  InvoiceItem,
  RevenuePeriod,
  SpendingTimeframe,
} from '../types/dashboard';

interface SearchSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  invoices: InvoiceItem[];
  revenuePeriod: RevenuePeriod;
  spendingTimeframe: SpendingTimeframe;
  onSelectPeriod: (period: RevenuePeriod) => void;
  onCycleInvoiceStatus: (id: string) => void;
}

export function SearchSheet({
  open,
  onOpenChange,
  searchQuery,
  onSearchChange,
  invoices,
  revenuePeriod,
  spendingTimeframe,
  onSelectPeriod,
  onCycleInvoiceStatus,
}: SearchSheetProps) {
  const q = searchQuery.trim().toLowerCase();

  const matchingInvoices = useMemo(() => {
    if (!q) return invoices.slice(0, 4);
    return invoices.filter(
      (inv) =>
        inv.clientName.toLowerCase().includes(q) ||
        inv.status.toLowerCase().includes(q) ||
        inv.dueDateLabel.toLowerCase().includes(q)
    );
  }, [invoices, q]);

  const matchingCategories = useMemo(() => {
    const cats = SPENDING_DATASETS[spendingTimeframe].categories;
    if (!q) return cats;
    return cats.filter((c) => c.label.toLowerCase().includes(q));
  }, [spendingTimeframe, q]);

  const matchingRevenueBars = useMemo(() => {
    const bars = REVENUE_DATASETS[revenuePeriod].bars;
    if (!q) return bars.slice(0, 4);
    return bars.filter(
      (b) =>
        b.label.toLowerCase().includes(q) ||
        b.displayValue.toLowerCase().includes(q)
    );
  }, [revenuePeriod, q]);

  const hasResults =
    matchingInvoices.length > 0 ||
    matchingCategories.length > 0 ||
    matchingRevenueBars.length > 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col border-l border-[var(--border-card)] bg-[var(--bg-card)] p-0 text-[var(--text-primary)] sm:max-w-md"
      >
        <SheetHeader className="border-b border-[var(--border-subtle)] px-5 py-4">
          <SheetTitle className="text-base font-semibold text-[var(--text-primary)]">
            Search Overview
          </SheetTitle>
          <SheetDescription className="text-xs text-[var(--text-secondary)]">
            Filter invoices, spending categories, and revenue periods across your workspace.
          </SheetDescription>
        </SheetHeader>

        <div className="border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <Input
              autoFocus
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search clients, categories, or months..."
              aria-label="Search dashboard records"
              className="h-10 rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] pl-10 pr-9 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search query"
                className="absolute right-3 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {!hasResults ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No matches for &ldquo;{searchQuery}&rdquo;
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Try searching for a client name, invoice status, or expense category.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onSearchChange('')}
                className="mt-3 rounded-full"
              >
                Reset filter
              </Button>
            </div>
          ) : (
            <>
              {/* Invoices Matches */}
              {matchingInvoices.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <FileText className="h-3.5 w-3.5" />
                      Invoices
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {matchingInvoices.length} shown
                    </span>
                  </div>
                  <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5">
                    {matchingInvoices.map((inv) => (
                      <div
                        key={inv.id}
                        className="flex items-center justify-between gap-2 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[var(--text-primary)]">
                            {inv.clientName}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            Due {inv.dueDateLabel} · {inv.relativeDue}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onCycleInvoiceStatus(inv.id)}
                            className="rounded-full border border-[var(--border-card)] bg-[var(--bg-card)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-blue)]"
                          >
                            {inv.status}
                          </button>
                          <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                            ${inv.amount.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Spending Categories Matches */}
              {matchingCategories.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <PieChart className="h-3.5 w-3.5" />
                      Spending ({spendingTimeframe})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {matchingCategories.map((cat) => (
                      <div
                        key={cat.id}
                        className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: cat.colorDark }}
                          />
                          <span className="font-medium text-[var(--text-primary)]">
                            {cat.label}
                          </span>
                        </div>
                        <span className="font-medium text-[var(--text-secondary)] tabular-nums">
                          ${cat.amount.toLocaleString()} ({cat.percentage}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Revenue Period Highlights */}
              {matchingRevenueBars.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <TrendingUp className="h-3.5 w-3.5" />
                      Revenue ({revenuePeriod})
                    </span>
                    <div className="flex gap-1">
                      {(['Weekly', 'Monthly', 'Yearly'] as RevenuePeriod[]).map(
                        (p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => onSelectPeriod(p)}
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors ${
                              p === revenuePeriod
                                ? 'bg-[#4B8DF8] text-white'
                                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {p}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {matchingRevenueBars.map((bar) => (
                      <div
                        key={bar.id}
                        className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-[var(--text-primary)]">
                          {bar.label}
                        </span>
                        <Badge
                          variant="secondary"
                          className="text-[10.5px] font-semibold tabular-nums"
                        >
                          {bar.displayValue}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

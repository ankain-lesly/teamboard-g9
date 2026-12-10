import React, { useMemo, useState } from 'react';
import { AiAssistantCard } from '../components/AiAssistantCard';
import { CalendarCard, getDayMetric } from '../components/CalendarCard';
import { InvoicesCard } from '../components/InvoicesCard';
import { RevenueCard } from '../components/RevenueCard';
import { SpendingCard } from '../components/SpendingCard';
import {
  CALENDAR_MONTHS,
  INITIAL_INVOICES,
  REVENUE_DATASETS,
  SPENDING_DATASETS,
} from '../data/dashboardData';
import { useThemeStore } from '../stores/useThemeStore';
import { useUiStore } from '../stores/useUiStore';
import {
  InvoiceItem,
  InvoiceStatus,
  RevenuePeriod,
  SpendingTimeframe,
} from '../types/dashboard';
import { computePaymentScore } from '../utils/localAssistant';

const STATUS_CYCLE: Record<InvoiceStatus, InvoiceStatus> = {
  Unpaid: 'Pending',
  Pending: 'Paid',
  Paid: 'Unpaid',
};

export function OverviewPage() {
  const theme = useThemeStore((s) => s.theme);
  const searchQuery = useUiStore((s) => s.globalSearchQuery);

  const [revenuePeriod, setRevenuePeriod] = useState<RevenuePeriod>('Yearly');
  const [monthIndex, setMonthIndex] = useState(1); // January, 2026
  const [selectedDay, setSelectedDay] = useState(11);
  const [spendingTimeframe, setSpendingTimeframe] =
    useState<SpendingTimeframe>('Last 30 Days');
  const [invoices, setInvoices] = useState<InvoiceItem[]>(INITIAL_INVOICES);

  const paymentScore = useMemo(
    () => computePaymentScore(invoices),
    [invoices]
  );

  const activeMonth = CALENDAR_MONTHS[monthIndex] ?? CALENDAR_MONTHS[1];
  const selectedDayMetric = useMemo(
    () => getDayMetric(monthIndex, selectedDay),
    [monthIndex, selectedDay]
  );

  function handleCycleInvoiceStatus(id: string) {
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === id ? { ...inv, status: STATUS_CYCLE[inv.status] } : inv
      )
    );
  }

  function handleAddInvoice(newInv: Omit<InvoiceItem, 'id'>) {
    setInvoices((prev) => [
      { ...newInv, id: `inv-${Date.now()}` },
      ...prev,
    ]);
  }

  return (
    <div
      aria-label="Overview Workspace"
      className="flex flex-1 flex-col gap-4 p-4 sm:p-6 lg:p-7"
    >
      {/* Top Bento Row: Revenue (2/3) + Calendar (1/3) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 flex flex-col [&>section]:flex-1">
          <RevenueCard
            period={revenuePeriod}
            onPeriodChange={setRevenuePeriod}
            theme={theme}
          />
        </div>

        <div className="lg:col-span-4 flex flex-col [&>section]:flex-1">
          <CalendarCard
            monthIndex={monthIndex}
            onMonthIndexChange={setMonthIndex}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
          />
        </div>
      </div>

      {/* Bottom Bento Row: AI Assistant + Spending + Invoices */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12 items-stretch">
        <div className="xl:col-span-4 flex flex-col [&>section]:flex-1">
          <AiAssistantCard
            context={{
              revenue: REVENUE_DATASETS[revenuePeriod],
              spending: SPENDING_DATASETS[spendingTimeframe],
              invoices,
              paymentScore,
              selectedDateLabel: `${activeMonth.label.split(',')[0]} ${selectedDay}`,
              selectedDayMetric,
            }}
          />
        </div>

        <div className="xl:col-span-4 flex flex-col [&>section]:flex-1">
          <SpendingCard
            timeframe={spendingTimeframe}
            onTimeframeChange={setSpendingTimeframe}
            theme={theme}
            searchQuery={searchQuery}
          />
        </div>

        <div className="md:col-span-2 xl:col-span-4 flex flex-col [&>section]:flex-1">
          <InvoicesCard
            invoices={invoices}
            paymentScore={paymentScore}
            searchQuery={searchQuery}
            onCycleStatus={handleCycleInvoiceStatus}
            onAddInvoice={handleAddInvoice}
          />
        </div>
      </div>
    </div>
  );
}

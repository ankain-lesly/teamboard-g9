import React, { useEffect, useMemo, useState } from 'react';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AiAssistantCard } from './components/AiAssistantCard';
import { AppSidebar } from './components/AppSidebar';
import { CalendarCard, getDayMetric } from './components/CalendarCard';
import { HeaderBar } from './components/HeaderBar';
import { InvoicesCard } from './components/InvoicesCard';
import { RevenueCard } from './components/RevenueCard';
import { SearchSheet } from './components/SearchSheet';
import { SpendingCard } from './components/SpendingCard';
import {
  CALENDAR_MONTHS,
  INITIAL_INVOICES,
  INITIAL_NOTIFICATIONS,
  REVENUE_DATASETS,
  SPENDING_DATASETS,
} from './data/dashboardData';
import { useTheme } from './hooks/useTheme';
import {
  InvoiceItem,
  InvoiceStatus,
  NotificationItem,
  RevenuePeriod,
  SpendingTimeframe,
} from './types/dashboard';
import { computePaymentScore } from './utils/localAssistant';

const STATUS_CYCLE: Record<InvoiceStatus, InvoiceStatus> = {
  Unpaid: 'Pending',
  Pending: 'Paid',
  Paid: 'Unpaid',
};

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSheetOpen, setSearchSheetOpen] = useState(false);
  const [revenuePeriod, setRevenuePeriod] = useState<RevenuePeriod>('Yearly');
  const [monthIndex, setMonthIndex] = useState(1); // January, 2026
  const [selectedDay, setSelectedDay] = useState(11);
  const [spendingTimeframe, setSpendingTimeframe] =
    useState<SpendingTimeframe>('Last 30 Days');
  const [invoices, setInvoices] = useState<InvoiceItem[]>(INITIAL_INVOICES);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );

  // Global Cmd/Ctrl + K shortcut to open Search Sheet
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchSheetOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const paymentScore = useMemo(
    () => computePaymentScore(invoices),
    [invoices]
  );

  const actionableInvoicesCount = useMemo(
    () => invoices.filter((inv) => inv.status !== 'Paid').length,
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

  function handleMarkAllNotificationsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }

  function handleExportSummary() {
    const rows = [
      ['Section', 'Item', 'Status/Note', 'Amount'],
      [
        'Revenue',
        revenuePeriod,
        REVENUE_DATASETS[revenuePeriod].deltaPercent,
        REVENUE_DATASETS[revenuePeriod].totalFormatted,
      ],
      [
        'Spending',
        spendingTimeframe,
        'Total',
        SPENDING_DATASETS[spendingTimeframe].totalFormatted,
      ],
      ...invoices.map((inv) => [
        'Invoice',
        inv.clientName,
        `${inv.status} (${inv.dueDateLabel})`,
        `$${inv.amount.toFixed(2)}`,
      ]),
    ];

    const csv = rows
      .map((r) =>
        r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'teamboard-overview-summary.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <TooltipProvider delay={150}>
      <SidebarProvider defaultOpen={true}>
        <AppSidebar
          actionableInvoicesCount={actionableInvoicesCount}
          revenueDelta={REVENUE_DATASETS[revenuePeriod].deltaPercent}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenSearch={() => setSearchSheetOpen(true)}
          onExportSummary={handleExportSummary}
        />

        <SidebarInset className="min-w-0 bg-[var(--bg-shell)] border border-[var(--border-card)] md:rounded-[24px] overflow-x-clip">
          <HeaderBar
            theme={theme}
            onToggleTheme={toggleTheme}
            searchQuery={searchQuery}
            onOpenSearch={() => setSearchSheetOpen(true)}
            onExportSummary={handleExportSummary}
            notifications={notifications}
            onMarkAllRead={handleMarkAllNotificationsRead}
          />

          <div
            aria-label="Financial Overview Workspace"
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
        </SidebarInset>

        <SearchSheet
          open={searchSheetOpen}
          onOpenChange={setSearchSheetOpen}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          invoices={invoices}
          revenuePeriod={revenuePeriod}
          spendingTimeframe={spendingTimeframe}
          onSelectPeriod={setRevenuePeriod}
          onCycleInvoiceStatus={handleCycleInvoiceStatus}
        />
      </SidebarProvider>
    </TooltipProvider>
  );
}

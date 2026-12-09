import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { InvoiceItem, InvoiceStatus } from '../types/dashboard';

interface InvoicesCardProps {
  invoices: InvoiceItem[];
  paymentScore: number;
  searchQuery: string;
  onCycleStatus: (id: string) => void;
  onAddInvoice: (invoice: Omit<InvoiceItem, 'id'>) => void;
}

const TOTAL_TICK_BARS = 32;

const STATUS_DOT_COLOR: Record<InvoiceStatus, string> = {
  Unpaid: 'bg-[#EF4444]',
  Paid: 'bg-[#22C55E]',
  Pending: 'bg-[#F59E0B]',
};

export function InvoicesCard({
  invoices,
  paymentScore,
  searchQuery,
  onCycleStatus,
  onAddInvoice,
}: InvoicesCardProps) {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [allSheetOpen, setAllSheetOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'All' | InvoiceStatus>('All');

  // New invoice form state
  const [clientName, setClientName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDateLabel, setDueDateLabel] = useState('Oct 15');
  const [relativeDue, setRelativeDue] = useState('in 2 weeks');
  const [status, setStatus] = useState<InvoiceStatus>('Pending');

  const filteredOverviewInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? invoices.filter(
          (inv) =>
            inv.clientName.toLowerCase().includes(q) ||
            inv.status.toLowerCase().includes(q) ||
            inv.dueDateLabel.toLowerCase().includes(q)
        )
      : invoices;
    return list.slice(0, 3);
  }, [invoices, searchQuery]);

  const sheetFilteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invoices.filter((inv) => {
      const matchesStatus =
        statusFilter === 'All' || inv.status === statusFilter;
      const matchesQuery =
        !q ||
        inv.clientName.toLowerCase().includes(q) ||
        inv.status.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [invoices, searchQuery, statusFilter]);

  const filledTicks = Math.round((paymentScore / 100) * TOTAL_TICK_BARS);

  function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!clientName.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
      return;
    }
    onAddInvoice({
      clientName: clientName.trim(),
      amount: numericAmount,
      dueDateLabel: dueDateLabel.trim() || 'Oct 15',
      relativeDue: relativeDue.trim() || 'in 2 weeks',
      status,
    });
    setClientName('');
    setAmount('');
    setAddDialogOpen(false);
  }

  return (
    <>
      <section
        aria-labelledby="invoices-heading"
        className="flex flex-col justify-between rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 transition-colors duration-200"
      >
        <div>
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <h2
              id="invoices-heading"
              className="text-fluid-card-title font-medium text-[var(--text-primary)]"
            >
              Invoices
            </h2>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setAddDialogOpen(true)}
              aria-label="Create new invoice"
              className="h-8 w-8 rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-blue)]"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {/* Payment Score Meter */}
          <div
            aria-label={`Payment Score: ${paymentScore} out of 100`}
            className="mt-4 flex items-center gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"
          >
            <span className="shrink-0 text-[11.5px] font-medium text-[var(--text-secondary)]">
              Payment Score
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
                        ? 'bg-[#D97706] dark:bg-[#EAB308]'
                        : 'bg-black/12 dark:bg-white/15'
                    }`}
                  />
                );
              })}
            </div>

            <span className="shrink-0 text-xs font-semibold text-[var(--text-primary)] tabular-nums">
              {paymentScore}
            </span>
          </div>

          {/* Invoice Rows */}
          <div className="mt-3 divide-y divide-[var(--border-subtle)]">
            {filteredOverviewInvoices.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                No invoices match &ldquo;{searchQuery}&rdquo;.
              </p>
            ) : (
              filteredOverviewInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="grid grid-cols-[1.05fr_1fr_1.15fr_auto] items-center gap-2 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[var(--text-primary)] tabular-nums">
                      {inv.dueDateLabel}
                    </p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">
                      {inv.relativeDue}
                    </p>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => onCycleStatus(inv.id)}
                      title="Click to cycle invoice status"
                      aria-label={`${inv.clientName} status ${inv.status}, click to update`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-blue)]/60 whitespace-nowrap"
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_COLOR[inv.status]}`}
                      />
                      <span>{inv.status}</span>
                    </button>
                  </div>

                  <span className="truncate font-medium text-[var(--text-primary)]">
                    {inv.clientName}
                  </span>

                  <span className="text-right font-medium text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                    ${inv.amount.toFixed(2)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Footer Action */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setAllSheetOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:text-[var(--accent-blue)]"
          >
            <span>View all invoices</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* New Invoice Centered Base UI Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 text-[var(--text-primary)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-[var(--text-primary)]">
              New Invoice
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--text-secondary)]">
              Create a receivable entry to update your invoice list and Payment Score.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateInvoice} className="space-y-3.5">
            <div>
              <label
                htmlFor="invoice-client"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Client Name
              </label>
              <Input
                id="invoice-client"
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Elena Rostova"
                className="mt-1.5 h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="invoice-amount"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Amount (USD)
                </label>
                <Input
                  id="invoice-amount"
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="450.00"
                  className="mt-1.5 h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-sm tabular-nums"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-[var(--text-secondary)]">
                  Status
                </span>
                <Select
                  value={status}
                  onValueChange={(val) => {
                    if (val) setStatus(val as InvoiceStatus);
                  }}
                >
                  <SelectTrigger
                    aria-label="Invoice status"
                    className="mt-1.5 h-9 w-full rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-sm"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] text-[var(--text-primary)]">
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Paid">Paid</SelectItem>
                    <SelectItem value="Unpaid">Unpaid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="invoice-date"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Due Date
                </label>
                <Input
                  id="invoice-date"
                  type="text"
                  value={dueDateLabel}
                  onChange={(e) => setDueDateLabel(e.target.value)}
                  className="mt-1.5 h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="invoice-relative"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Timeframe Note
                </label>
                <Input
                  id="invoice-relative"
                  type="text"
                  value={relativeDue}
                  onChange={(e) => setRelativeDue(e.target.value)}
                  className="mt-1.5 h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-sm"
                />
              </div>
            </div>

            <DialogFooter className="mx-0 mb-0 mt-2 rounded-none border-0 bg-transparent p-0 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddDialogOpen(false)}
                className="rounded-full"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-full bg-[#4B8DF8] dark:bg-[#6CA6FF] text-white hover:opacity-90"
              >
                Add Invoice
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View All Invoices Slide-Over Base UI Sheet */}
      <Sheet open={allSheetOpen} onOpenChange={setAllSheetOpen}>
        <SheetContent
          side="right"
          className="flex w-full flex-col border-l border-[var(--border-card)] bg-[var(--bg-card)] p-0 text-[var(--text-primary)] sm:max-w-lg"
        >
          <SheetHeader className="border-b border-[var(--border-subtle)] px-5 py-4">
            <SheetTitle className="text-base font-semibold text-[var(--text-primary)]">
              All Invoices ({sheetFilteredInvoices.length})
            </SheetTitle>
            <SheetDescription className="text-xs text-[var(--text-secondary)]">
              Click any status pill to update payment status and live Payment Score ({paymentScore}/100).
            </SheetDescription>
          </SheetHeader>

          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-5 py-3">
            <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
              {(['All', 'Unpaid', 'Pending', 'Paid'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                    statusFilter === tab
                      ? 'bg-[#111318] text-white dark:bg-white dark:text-[#111215]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <Button
              type="button"
              size="sm"
              onClick={() => {
                setAllSheetOpen(false);
                setAddDialogOpen(true);
              }}
              className="rounded-full bg-[#4B8DF8] dark:bg-[#6CA6FF] text-xs text-white hover:opacity-90"
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              New
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-2 divide-y divide-[var(--border-subtle)]">
            {sheetFilteredInvoices.map((inv) => (
              <div
                key={inv.id}
                className="grid grid-cols-[1fr_1fr_1.3fr_auto] items-center gap-3 py-3.5 text-xs"
              >
                <div>
                  <p className="font-medium text-[var(--text-primary)] tabular-nums">
                    {inv.dueDateLabel}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {inv.relativeDue}
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => onCycleStatus(inv.id)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-blue)]"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_COLOR[inv.status]}`}
                    />
                    <span>{inv.status}</span>
                  </button>
                </div>
                <span className="truncate font-medium text-[var(--text-primary)]">
                  {inv.clientName}
                </span>
                <span className="text-right font-semibold text-[var(--text-primary)] tabular-nums">
                  ${inv.amount.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

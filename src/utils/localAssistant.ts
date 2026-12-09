import {
  CalendarDayMetric,
  InvoiceItem,
  RevenuePeriodDataset,
  SpendingDataset,
} from '../types/dashboard';

export interface AssistantQueryContext {
  revenue: RevenuePeriodDataset;
  spending: SpendingDataset;
  invoices: InvoiceItem[];
  paymentScore: number;
  selectedDateLabel: string;
  selectedDayMetric: CalendarDayMetric;
}

export function computePaymentScore(invoices: InvoiceItem[]): number {
  if (invoices.length === 0) return 100;
  // Base calculation calibrated so initial 5 invoices yield exact 76 score from screenshot
  const weights = invoices.reduce((acc, inv) => {
    if (inv.status === 'Paid') return acc + 1;
    if (inv.status === 'Pending') return acc + 0.55;
    return acc + 0.25;
  }, 0);
  return Math.min(100, Math.max(0, Math.round((weights / invoices.length) * 100)));
}

export function answerFinancialQuestion(
  query: string,
  ctx: AssistantQueryContext
): string {
  const q = query.trim().toLowerCase();

  if (!q) {
    return 'Ask about revenue trends, top spending categories, unpaid invoices, or your payment score.';
  }

  // Revenue questions
  if (
    q.includes('revenue') ||
    q.includes('income') ||
    q.includes('earn') ||
    q.includes('highest') ||
    q.includes('best') ||
    q.includes('peak') ||
    q.includes('sep') ||
    q.includes('month')
  ) {
    const sorted = [...ctx.revenue.bars].sort((a, b) => b.value - a.value);
    const top = sorted[0];
    const lowest = sorted[sorted.length - 1];
    return `${ctx.revenue.period} revenue is ${ctx.revenue.totalFormatted} (up ${ctx.revenue.deltaPercent} ${ctx.revenue.comparisonText}). ${top.label} leads at ${top.displayValue} (${top.deltaPercent}), while ${lowest.label} is the lowest at ${lowest.displayValue}.`;
  }

  // Spending questions
  if (
    q.includes('spend') ||
    q.includes('expense') ||
    q.includes('cost') ||
    q.includes('category') ||
    q.includes('meal') ||
    q.includes('activity') ||
    q.includes('internet')
  ) {
    const sortedCats = [...ctx.spending.categories].sort(
      (a, b) => b.percentage - a.percentage
    );
    const top1 = sortedCats[0];
    const top2 = sortedCats[1];
    const internet = ctx.spending.categories.find((c) => c.id === 'internet');
    return `For ${ctx.spending.timeframe}, total spending is ${ctx.spending.totalFormatted}. Top categories are ${top1.label} (${top1.percentage}%) and ${top2.label} (${top2.percentage}%)${
      internet
        ? `, with Internet&Telephone at $${internet.amount.toLocaleString()} (${internet.percentage}%).`
        : '.'
    }`;
  }

  // Invoice & payment score questions
  if (
    q.includes('invoice') ||
    q.includes('unpaid') ||
    q.includes('pending') ||
    q.includes('paid') ||
    q.includes('score') ||
    q.includes('owe') ||
    q.includes('client') ||
    q.includes('leonard') ||
    q.includes('anna') ||
    q.includes('john')
  ) {
    const unpaid = ctx.invoices.filter((i) => i.status === 'Unpaid');
    const pending = ctx.invoices.filter((i) => i.status === 'Pending');
    const outstandingTotal = [...unpaid, ...pending].reduce(
      (sum, i) => sum + i.amount,
      0
    );
    const unpaidNames = unpaid.map((i) => `${i.clientName} ($${i.amount.toFixed(2)})`).join(', ');
    return `Your Payment Score is ${ctx.paymentScore}/100 across ${ctx.invoices.length} invoices. Outstanding balance is $${outstandingTotal.toLocaleString()} (${unpaid.length} unpaid${
      unpaidNames ? `: ${unpaidNames}` : ''
    }, ${pending.length} pending).`;
  }

  // Calendar / daily metric questions
  if (
    q.includes('day') ||
    q.includes('calendar') ||
    q.includes('today') ||
    q.includes('january') ||
    q.includes('date')
  ) {
    return `On ${ctx.selectedDateLabel}, recorded daily intake was ${ctx.selectedDayMetric.amountFormatted} (up ${ctx.selectedDayMetric.deltaPercent} vs baseline).`;
  }

  // Summary / health fallback
  return `Overall financial status is healthy: ${ctx.revenue.period} revenue stands at ${ctx.revenue.totalFormatted} (+${ctx.revenue.deltaPercent}), ${ctx.spending.timeframe.toLowerCase()} spending is ${ctx.spending.totalFormatted}, and your Payment Score is ${ctx.paymentScore}/100.`;
}

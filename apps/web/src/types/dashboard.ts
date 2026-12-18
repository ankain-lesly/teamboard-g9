export type ThemeMode = 'dark' | 'light';

export type RevenuePeriod = 'Weekly' | 'Monthly' | 'Yearly' | 'Range';

export interface RevenueBarPoint {
  id: string;
  label: string;
  value: number;
  displayValue: string;
  deltaPercent: string;
  isDefaultHighlighted?: boolean;
}

export interface RevenuePeriodDataset {
  period: RevenuePeriod;
  totalFormatted: string;
  totalNumeric: number;
  deltaPercent: string;
  comparisonText: string;
  bars: RevenueBarPoint[];
  yTicks: number[];
  maxScale: number;
}

export type SpendingTimeframe = 'Last 30 Days' | 'Last 90 Days' | 'This Year';

export interface SpendingCategory {
  id: string;
  label: string;
  amount: number;
  percentage: number;
  colorDark: string;
  colorLight: string;
}

export interface SpendingDataset {
  timeframe: SpendingTimeframe;
  totalFormatted: string;
  totalNumeric: number;
  defaultActiveCategoryId: string;
  insight: string;
  categories: SpendingCategory[];
}

export type InvoiceStatus = 'Unpaid' | 'Paid' | 'Pending';

export interface InvoiceItem {
  id: string;
  dueDateLabel: string;
  relativeDue: string;
  status: InvoiceStatus;
  clientName: string;
  amount: number;
}

export interface CalendarDayMetric {
  day: number;
  amountFormatted: string;
  deltaPercent: string;
  isPositive: boolean;
}

export interface CalendarMonthConfig {
  key: string;
  label: string;
  leadingEmptyCount: number;
  daysInMonth: number;
  trailingEmptyCount: number;
  defaultSelectedDay: number;
  dailyMetrics: Record<number, CalendarDayMetric>;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timeAgo: string;
  unread: boolean;
  route?: string;
  assignedToCurrentUser?: boolean;
}

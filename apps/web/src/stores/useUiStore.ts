import { create } from 'zustand';
import { INITIAL_NOTIFICATIONS } from '../data/dashboardData';
import { NotificationItem } from '../types/dashboard';

interface ToastNotification {
  id: number;
  message: string;
  tone?: 'default' | 'success' | 'info';
}

interface UiState {
  searchSheetOpen: boolean;
  globalSearchQuery: string;
  notifications: NotificationItem[];
  toast: ToastNotification | null;
  setSearchSheetOpen: (open: boolean) => void;
  toggleSearchSheet: () => void;
  setGlobalSearchQuery: (query: string) => void;
  markAllNotificationsRead: () => void;
  showToast: (message: string, tone?: 'default' | 'success' | 'info') => void;
  clearToast: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  searchSheetOpen: false,
  globalSearchQuery: '',
  notifications: INITIAL_NOTIFICATIONS,
  toast: null,
  setSearchSheetOpen: (open) => set({ searchSheetOpen: open }),
  toggleSearchSheet: () =>
    set((state) => ({ searchSheetOpen: !state.searchSheetOpen })),
  setGlobalSearchQuery: (query) => set({ globalSearchQuery: query }),
  markAllNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, unread: false })),
    })),
  showToast: (message, tone = 'success') =>
    set({ toast: { id: Date.now(), message, tone } }),
  clearToast: () => set({ toast: null }),
}));

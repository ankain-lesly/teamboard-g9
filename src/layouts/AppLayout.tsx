import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { CheckCircle2, Info, X } from 'lucide-react';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppSidebar } from '../components/AppSidebar';
import { HeaderBar } from '../components/HeaderBar';
import { SearchSheet } from '../components/SearchSheet';
import { useThemeStore } from '../stores/useThemeStore';
import { useUiStore } from '../stores/useUiStore';

export function AppLayout() {
  const theme = useThemeStore((s) => s.theme);
  const toggleSearchSheet = useUiStore((s) => s.toggleSearchSheet);
  const toast = useUiStore((s) => s.toast);
  const clearToast = useUiStore((s) => s.clearToast);

  // Sync theme class with DOM on mount/change
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Global Cmd/Ctrl + K shortcut to open Search Sheet
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        toggleSearchSheet();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleSearchSheet]);

  // Auto-dismiss toast notifications
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      clearToast();
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  return (
    <TooltipProvider delay={150}>
      <SidebarProvider defaultOpen={true}>
        <AppSidebar />

        <SidebarInset className="min-w-0 bg-[var(--bg-shell)] border border-[var(--border-card)] md:rounded-[24px] overflow-x-clip">
          <HeaderBar />

          <main className="flex flex-1 flex-col min-w-0">
            <Outlet />
          </main>
        </SidebarInset>

        <SearchSheet />

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed right-4 bottom-4 z-50 flex items-center gap-2.5 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] px-4 py-3 text-xs font-medium text-[var(--text-primary)] shadow-xl animate-in fade-in slide-in-from-bottom-2"
          >
            {toast.tone === 'info' ? (
              <Info className="h-4 w-4 shrink-0 text-[var(--accent-blue)]" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22C55E]" />
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={clearToast}
              aria-label="Dismiss notification"
              className="ml-1 rounded-full p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </SidebarProvider>
    </TooltipProvider>
  );
}

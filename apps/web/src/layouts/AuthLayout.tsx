import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { CheckCircle2, Info, Moon, Sun, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthStudioIllustration } from '../components/AuthStudioIllustration';
import { useThemeStore } from '../stores/useThemeStore';
import { useUiStore } from '../stores/useUiStore';

function TeamBoardBrandMark() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle
        cx="16"
        cy="16"
        r="15"
        className="fill-[#222226] dark:fill-[#26262B] stroke-black/10 dark:stroke-white/10"
        strokeWidth="1"
      />
      <path
        d="M8.5 10.2L15.1 16L8.5 21.8V10.2Z"
        className="fill-[#52525B] dark:fill-[#686870]"
      />
      <path
        d="M23.5 10.2L16.9 16L23.5 21.8V10.2Z"
        className="fill-[#111318] dark:fill-[#F5F5F7]"
      />
    </svg>
  );
}

export function AuthLayout() {
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const toast = useUiStore((s) => s.toast);
  const clearToast = useUiStore((s) => s.clearToast);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      clearToast();
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  return (
    <div className="relative flex min-h-screen flex-col bg-[var(--bg-backdrop)] text-[var(--text-primary)] transition-colors duration-200">
      {/* Minimal Top Bar */}
      <header className="flex items-center justify-between px-5 py-4 sm:px-8">
        <div className="flex items-center gap-2.5">
          <TeamBoardBrandMark />
          <div className="leading-tight">
            <span className="block font-display text-sm font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              TeamBoard
            </span>
            <span className="block text-[11px] text-[var(--text-muted)] whitespace-nowrap">
              Internal Hub
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={toggleTheme}
          aria-label={
            theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          }
          className="h-9 w-9 rounded-full border-[var(--border-card)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)]"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-slate-700" />
          )}
        </Button>
      </header>

      {/* Main Split Container */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid w-full grid-cols-1 overflow-hidden rounded-[28px] border border-[var(--border-card)] bg-[var(--bg-shell)] shadow-[var(--shell-shadow)] lg:grid-cols-12">
          {/* Left Studio Illustration Panel */}
          <aside className="hidden flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 lg:col-span-5 lg:flex">
            <div>
              <p className="text-xs font-medium text-[var(--accent-blue)]">
                Internal Workspace
              </p>
              <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[var(--text-primary)] [text-wrap:balance]">
                One internal hub for notices, people, and shared docs.
              </h1>
              <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Access company announcements, department directories, and shared
                resources with role-based permissions.
              </p>
            </div>

            <div className="my-6 text-[var(--text-primary)]">
              <AuthStudioIllustration />
            </div>

            <p className="text-[11px] text-[var(--text-muted)]">
              Admin-provisioned directory access · Protected workspace
            </p>
          </aside>

          {/* Right Form Viewport */}
          <section className="flex flex-col justify-center bg-[var(--bg-shell)] p-6 sm:p-8 lg:col-span-7 lg:p-10">
            <Outlet />
          </section>
        </div>
      </main>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 z-50 flex items-center gap-2.5 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] px-4 py-3 text-xs font-medium text-[var(--text-primary)] shadow-xl"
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
    </div>
  );
}

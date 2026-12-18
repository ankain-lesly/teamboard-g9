import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Check, ChevronDown, Moon, Search, Sun } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useSessionStore } from '../stores/useSessionStore';
import { useThemeStore } from '../stores/useThemeStore';
import { useUiStore } from '../stores/useUiStore';
import { ProfileMenuContent } from './ProfileMenuContent';

const ROUTE_TITLES: Array<{ path: string; title: string }> = [
  { path: '/directory', title: 'Directory' },
  { path: '/announcements', title: 'Announcements' },
  { path: '/documents', title: 'Documents' },
  { path: '/events', title: 'Events & Calendar' },
  { path: '/org-chart', title: 'Org Chart' },
  { path: '/activity-logs', title: 'Activity Logs' },
  { path: '/departments', title: 'Departments' },
  { path: '/feedback', title: 'Feedback' },
  { path: '/settings', title: 'Settings' },
];

export function HeaderBar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const currentUser = useSessionStore((s) => s.currentUser);
  const searchQuery = useUiStore((s) => s.globalSearchQuery);
  const setSearchSheetOpen = useUiStore((s) => s.setSearchSheetOpen);
  const notifications = useUiStore((s) => s.notifications);
  const markAllRead = useUiStore((s) => s.markAllNotificationsRead);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const hasSearchFilter = searchQuery.trim().length > 0;

  const activeTitle =
    ROUTE_TITLES.find((r) => pathname.startsWith(r.path))?.title ?? 'Overview';

  const fullName = currentUser.profile
    ? `${currentUser.profile.firstName} ${currentUser.profile.lastName}`
    : currentUser.email;
  const initials = currentUser.profile
    ? `${currentUser.profile.firstName[0] ?? ''}${
        currentUser.profile.lastName[0] ?? ''
      }`.toUpperCase()
    : 'TB';

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-shell)]/90 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-7">
      {/* Left Zone: SidebarTrigger + Separator + Breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        <SidebarTrigger
          aria-label="Toggle navigation sidebar"
          className="h-9 w-9 shrink-0 rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
        />
        <Separator
          orientation="vertical"
          className="hidden sm:block h-5 bg-[var(--border-card)]"
        />

        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hidden sm:inline-flex">
              <BreadcrumbLink
                render={<Link to="/" />}
                className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                TeamBoard
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden sm:inline-flex text-[var(--text-muted)]" />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-display text-fluid-card-title font-semibold tracking-tight text-[var(--text-primary)] truncate">
                {activeTitle}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* Right Zone: Search Trigger (Button on mobile, Pill on desktop) + Desktop Theme Toggle + Profile + Alerts */}
      <div className="flex items-center justify-end gap-2 sm:gap-2.5 shrink-0">
        {/* Mobile Search Icon Button */}
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setSearchSheetOpen(true)}
          aria-label="Open search sheet"
          className="relative inline-flex md:hidden h-9 w-9 shrink-0 rounded-full border-[var(--border-card)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
        >
          <Search className="h-4 w-4" />
          {hasSearchFilter && (
            <span
              aria-hidden="true"
              className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--accent-blue)] ring-2 ring-[var(--bg-card)]"
            />
          )}
        </Button>

        {/* Desktop Search Sheet Trigger Pill */}
        <button
          type="button"
          onClick={() => setSearchSheetOpen(true)}
          aria-label="Open search sheet"
          className="hidden md:flex h-9 w-[210px] lg:w-[244px] items-center justify-between gap-2 rounded-full border border-[var(--border-card)] bg-[var(--bg-card)] px-3.5 text-left text-xs transition-colors hover:border-[var(--accent-blue)]/60 hover:bg-[var(--bg-elevated)]"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Search
              className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <span
              className={`truncate ${
                hasSearchFilter
                  ? 'font-medium text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {hasSearchFilter ? searchQuery : 'Search TeamBoard...'}
            </span>
          </span>
          <kbd className="shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-muted)]">
            ⌘K
          </kbd>
        </button>

        {/* Theme Switcher — Desktop Only (Hidden on Mobile Devices) */}
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={toggleTheme}
                aria-label={
                  theme === 'dark'
                    ? 'Switch to light mode'
                    : 'Switch to dark mode'
                }
                className="hidden md:inline-flex h-9 w-9 shrink-0 rounded-full border-[var(--border-card)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)]"
              />
            }
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" />
            )}
          </TooltipTrigger>
          <TooltipContent side="bottom">
            {theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          </TooltipContent>
        </Tooltip>

        {/* User Profile Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="outline"
                aria-label="Account menu"
                className="h-9 rounded-full border-[var(--border-card)] bg-[var(--bg-card)] px-1.5 md:pl-1.5 md:pr-2.5 hover:bg-[var(--bg-elevated)]"
              />
            }
          >
            <Avatar className="h-6 w-6">
              <AvatarImage
                src={currentUser.profile?.avatarUrl ?? undefined}
                alt={fullName}
                referrerPolicy="no-referrer"
              />
              <AvatarFallback className="bg-[var(--accent-blue)] text-[10px] font-semibold text-white">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="hidden lg:flex flex-col items-start text-left leading-tight">
              <span className="text-xs font-medium text-[var(--text-primary)] whitespace-nowrap">
                {fullName}
              </span>
              <span className="text-[10px] text-[var(--text-muted)] whitespace-nowrap">
                {currentUser.email}
              </span>
            </div>
            <ChevronDown className="hidden md:block h-3.5 w-3.5 text-[var(--text-muted)]" />
          </DropdownMenuTrigger>

          <ProfileMenuContent side="bottom" align="end" sideOffset={8} />
        </DropdownMenu>

        {/* Notifications Popover */}
        <Popover>
          <PopoverTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={`Notifications${
                  unreadCount > 0 ? ` (${unreadCount} unread)` : ''
                }`}
                className="relative h-9 w-9 shrink-0 rounded-full border-[var(--border-card)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)]"
              />
            }
          >
            <Bell className="h-4 w-4 text-[var(--text-primary)]" />
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#F97316] ring-2 ring-[var(--bg-card)]"
              />
            )}
          </PopoverTrigger>

          <PopoverContent
            align="end"
            sideOffset={8}
            className="w-80 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-3.5 text-[var(--text-primary)] shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <Badge
                    variant="secondary"
                    className="h-4 px-1.5 text-[10px] tabular-nums"
                  >
                    {unreadCount}
                  </Badge>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-blue)] hover:underline"
                >
                  <Check className="h-3 w-3" />
                  Mark all read
                </button>
              )}
            </div>

            <ul className="mt-2.5 flex flex-col gap-2">
              {notifications.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (item.route) navigate(item.route);
                    }}
                    className={`w-full rounded-xl p-2.5 text-left text-xs transition-colors hover:border-[var(--accent-blue)]/40 ${
                      item.unread
                        ? item.assignedToCurrentUser
                          ? 'border border-[var(--accent-blue)]/40 bg-[var(--accent-blue)]/10 ring-1 ring-[var(--accent-blue)]/10'
                          : 'bg-[var(--bg-elevated)]'
                        : 'bg-transparent opacity-75 hover:bg-[var(--bg-elevated)]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[var(--text-primary)]">
                        {item.title}
                      </span>
                      <span className="text-[10.5px] text-[var(--text-muted)] whitespace-nowrap">
                        {item.timeAgo}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-[var(--text-secondary)]">
                      {item.detail}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </PopoverContent>
        </Popover>
      </div>
    </header>
  );
}

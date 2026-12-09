import React from 'react';
import { Download, LogOut, Moon, Sparkles, Sun } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { USER_PROFILE } from '../data/dashboardData';
import { ThemeMode } from '../types/dashboard';

interface ProfileMenuContentProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onExportSummary: () => void;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
}

export function ProfileMenuContent({
  theme,
  onToggleTheme,
  onOpenSearch,
  onExportSummary,
  side = 'bottom',
  align = 'end',
  sideOffset = 8,
}: ProfileMenuContentProps) {
  return (
    <DropdownMenuContent
      side={side}
      align={align}
      sideOffset={sideOffset}
      className="w-60 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-1.5 text-[var(--text-primary)] shadow-xl"
    >
      <DropdownMenuGroup>
        <DropdownMenuLabel className="px-2.5 py-2">
          <div className="flex items-center gap-2.5">
            <Avatar className="h-8 w-8">
              <AvatarImage
                src={USER_PROFILE.avatarUrl}
                alt={USER_PROFILE.name}
                referrerPolicy="no-referrer"
              />
              <AvatarFallback className="bg-[var(--accent-blue)] text-xs text-white">
                EP
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {USER_PROFILE.name}
              </p>
              <p className="truncate text-[11px] font-normal text-[var(--text-secondary)]">
                {USER_PROFILE.role} · {USER_PROFILE.email}
              </p>
            </div>
          </div>
        </DropdownMenuLabel>
      </DropdownMenuGroup>

      <DropdownMenuSeparator className="bg-[var(--border-subtle)]" />

      <DropdownMenuGroup>
        <DropdownMenuItem
          onClick={onToggleTheme}
          className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium"
        >
          <span className="inline-flex items-center gap-2">
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-slate-700" />
            )}
            <span>
              {theme === 'dark'
                ? 'Switch to Light Mode'
                : 'Switch to Dark Mode'}
            </span>
          </span>
          <Badge variant="secondary" className="text-[10px]">
            {theme === 'dark' ? 'Dark' : 'Light'}
          </Badge>
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={onOpenSearch}
          className="rounded-xl px-2.5 py-2 text-xs font-medium"
        >
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
          <span>Quick Search</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={onExportSummary}
          className="rounded-xl px-2.5 py-2 text-xs font-medium"
        >
          <Download className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
          <span>Export Overview CSV</span>
        </DropdownMenuItem>
      </DropdownMenuGroup>

      <DropdownMenuSeparator className="bg-[var(--border-subtle)]" />

      <DropdownMenuGroup>
        <DropdownMenuItem
          variant="destructive"
          className="rounded-xl px-2.5 py-2 text-xs font-medium"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuGroup>
    </DropdownMenuContent>
  );
}

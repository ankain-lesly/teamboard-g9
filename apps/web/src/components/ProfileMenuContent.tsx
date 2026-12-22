import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LogOut,
  Moon,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@/components/ui/dropdown-menu';
import {
  useLogoutMutation,
  useSwitchRoleMutation,
} from '@/lib/api/auth.api';
import { Role } from '@/lib/types';
import { useSessionStore } from '../stores/useSessionStore';
import { useThemeStore } from '../stores/useThemeStore';
import { useUiStore } from '../stores/useUiStore';

interface ProfileMenuContentProps {
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  onActionComplete?: () => void;
}

const ROLE_LABELS: Record<Role, string> = {
  [Role.ADMIN]: 'Admin',
  [Role.EMPLOYEE]: 'Employee',
  [Role.VIEWER]: 'Viewer',
};

export function ProfileMenuContent({
  side = 'bottom',
  align = 'end',
  sideOffset = 8,
  onActionComplete,
}: ProfileMenuContentProps) {
  const navigate = useNavigate();
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const currentUser = useSessionStore((s) => s.currentUser);
  const setSearchSheetOpen = useUiStore((s) => s.setSearchSheetOpen);
  const showToast = useUiStore((s) => s.showToast);
  const switchRoleMutation = useSwitchRoleMutation();
  const logoutMutation = useLogoutMutation();

  const fullName = currentUser.profile
    ? `${currentUser.profile.firstName} ${currentUser.profile.lastName}`
    : currentUser.email;
  const initials = currentUser.profile
    ? `${currentUser.profile.firstName[0] ?? ''}${
        currentUser.profile.lastName[0] ?? ''
      }`.toUpperCase()
    : 'TB';
  const roleLabel = ROLE_LABELS[currentUser.role];
  const canSwitchRoles =
    currentUser.canSwitchRoles ||
    currentUser.role === Role.ADMIN ||
    currentUser.role === Role.EMPLOYEE;
  const switchableRoles =
    (currentUser.switchableRoles?.length ?? 0) > 0
      ? currentUser.switchableRoles
      : currentUser.role === Role.ADMIN
        ? [Role.ADMIN, Role.EMPLOYEE, Role.VIEWER]
        : currentUser.role === Role.EMPLOYEE
          ? [Role.EMPLOYEE, Role.VIEWER]
          : [];

  function handleRoleChange(nextRole: string) {
    if (!switchableRoles.includes(nextRole as Role)) {
      showToast(
        `Access denied: this account cannot switch to ${ROLE_LABELS[nextRole as Role] ?? nextRole}.`,
        'info'
      );
      return;
    }
    if (
      nextRole === Role.ADMIN ||
      nextRole === Role.EMPLOYEE ||
      nextRole === Role.VIEWER
    ) {
      switchRoleMutation.mutate(nextRole, {
        onSuccess: () => {
          showToast(`Switched preview role to ${ROLE_LABELS[nextRole]}`);
          onActionComplete?.();
        },
        onError: (error) => {
          showToast(
            error instanceof Error
              ? error.message
              : 'Access denied: this role cannot be selected.',
            'info'
          );
        },
      });
    }
  }

  return (
    <DropdownMenuContent
      side={side}
      align={align}
      sideOffset={sideOffset}
      className="w-64 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-1.5 text-[var(--text-primary)] shadow-xl"
    >
      <DropdownMenuGroup>
        <DropdownMenuLabel className="px-2.5 py-2">
          <div className="flex items-center gap-2.5">
            <Avatar className="h-8 w-8">
              <AvatarImage
                src={currentUser.profile?.avatarUrl ?? undefined}
                alt={fullName}
                referrerPolicy="no-referrer"
              />
              <AvatarFallback className="bg-[var(--accent-blue)] text-xs font-semibold text-white">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {fullName}
              </p>
              <p className="truncate text-[11px] font-normal text-[var(--text-secondary)]">
                {roleLabel} · {currentUser.email}
              </p>
            </div>
          </div>
        </DropdownMenuLabel>
      </DropdownMenuGroup>

      <DropdownMenuSeparator className="bg-[var(--border-subtle)]" />

      <DropdownMenuGroup>
        <DropdownMenuItem
          onClick={() => {
            toggleTheme();
            onActionComplete?.();
          }}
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
          onClick={() => {
            onActionComplete?.();
            setSearchSheetOpen(true);
          }}
          className="rounded-xl px-2.5 py-2 text-xs font-medium"
        >
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
          <span>Quick Search</span>
        </DropdownMenuItem>

        {canSwitchRoles && switchableRoles.length > 0 && (
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="rounded-xl px-2.5 py-2 text-xs font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            <span className="flex-1">Role: {roleLabel}</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-44 rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] p-1 text-[var(--text-primary)] shadow-xl">
            <DropdownMenuRadioGroup
              value={currentUser.role}
              onValueChange={handleRoleChange}
            >
              {switchableRoles.includes(Role.ADMIN) && (
                <DropdownMenuRadioItem
                  value={Role.ADMIN}
                  className="rounded-lg text-xs"
                >
                  Admin (Full Access)
                </DropdownMenuRadioItem>
              )}
              {switchableRoles.includes(Role.EMPLOYEE) && (
                <DropdownMenuRadioItem
                  value={Role.EMPLOYEE}
                  className="rounded-lg text-xs"
                >
                  Employee (Standard)
                </DropdownMenuRadioItem>
              )}
              {switchableRoles.includes(Role.VIEWER) && (
                <DropdownMenuRadioItem
                  value={Role.VIEWER}
                  className="rounded-lg text-xs"
                >
                  Viewer (Read Only)
                </DropdownMenuRadioItem>
              )}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        )}

        <DropdownMenuItem
          onClick={() => {
            onActionComplete?.();
            navigate('/settings');
          }}
          className="rounded-xl px-2.5 py-2 text-xs font-medium"
        >
          <Settings className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
          <span>Account Settings</span>
        </DropdownMenuItem>
      </DropdownMenuGroup>

      <DropdownMenuSeparator className="bg-[var(--border-subtle)]" />

      <DropdownMenuGroup>
        <DropdownMenuItem
          variant="destructive"
          disabled={logoutMutation.isPending}
          onClick={() => {
            logoutMutation.mutate(undefined, {
              onSuccess: () => {
                onActionComplete?.();
                showToast('Signed out of TeamBoard', 'info');
                navigate('/login', { replace: true });
              },
            });
          }}
          className="rounded-xl px-2.5 py-2 text-xs font-medium"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuGroup>
    </DropdownMenuContent>
  );
}

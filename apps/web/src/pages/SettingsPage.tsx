import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  LogOut,
  Moon,
  Save,
  ShieldCheck,
  Sun,
  UserCog,
  X,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useCurrentUserQuery,
  useLogoutMutation,
  useSwitchRoleMutation,
  useUpdateProfileMutation,
} from '@/lib/api/auth.api';
import { useDepartmentsQuery } from '@/lib/api/departments.api';
import { Role } from '@/lib/types';
import { usePermissions } from '../stores/useSessionStore';
import { useThemeStore } from '../stores/useThemeStore';
import { useUiStore } from '../stores/useUiStore';

const ROLE_CARDS: Array<{
  role: Role;
  title: string;
  description: string;
}> = [
  {
    role: Role.ADMIN,
    title: 'Admin',
    description:
      'Full access to employee management, departments, pinning/deleting notices, and category controls.',
  },
  {
    role: Role.EMPLOYEE,
    title: 'Employee',
    description:
      'Can post announcements, upload shared documents, browse directory, and submit feedback.',
  },
  {
    role: Role.VIEWER,
    title: 'Viewer',
    description:
      'Read-only access across directory, announcements, documents, and departments plus feedback.',
  },
];

export function SettingsPage() {
  const navigate = useNavigate();
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const showToast = useUiStore((s) => s.showToast);

  const { data: currentUser } = useCurrentUserQuery();
  const { data: departmentsData } = useDepartmentsQuery();
  const updateProfile = useUpdateProfileMutation();
  const switchRole = useSwitchRoleMutation();
  const logoutMutation = useLogoutMutation();
  const permissions = usePermissions();

  const departments = departmentsData?.data ?? [];

  const [firstName, setFirstName] = useState(
    currentUser?.profile?.firstName ?? ''
  );
  const [lastName, setLastName] = useState(
    currentUser?.profile?.lastName ?? ''
  );
  const [jobTitle, setJobTitle] = useState(
    currentUser?.profile?.jobTitle ?? ''
  );
  const [phone, setPhone] = useState(currentUser?.profile?.phone ?? '');
  const [departmentId, setDepartmentId] = useState(
    currentUser?.profile?.departmentId ?? 'dept-ops'
  );

  useEffect(() => {
    if (!currentUser?.profile) return;
    setFirstName(currentUser.profile.firstName);
    setLastName(currentUser.profile.lastName);
    setJobTitle(currentUser.profile.jobTitle);
    setPhone(currentUser.profile.phone ?? '');
    setDepartmentId(currentUser.profile.departmentId);
  }, [currentUser]);

  const fullName = `${firstName} ${lastName}`.trim() || currentUser.email;
  const initials = `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase() || 'TB';

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !jobTitle.trim()) return;

    updateProfile.mutate(
      {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        jobTitle: jobTitle.trim(),
        phone: phone.trim() || null,
        departmentId,
      },
      {
        onSuccess: () => {
          showToast('Profile settings saved');
        },
      }
    );
  }

  function handleRoleSwitch(nextRole: Role) {
    if (nextRole === permissions.role) return;
    const allowedRoles =
      currentUser.switchableRoles?.length
        ? currentUser.switchableRoles
        : currentUser.role === Role.ADMIN
          ? [Role.ADMIN, Role.EMPLOYEE, Role.VIEWER]
          : currentUser.role === Role.EMPLOYEE
            ? [Role.EMPLOYEE, Role.VIEWER]
            : [];
    if (!allowedRoles.includes(nextRole)) {
      showToast(
        `Access denied: your account is not permitted to switch to ${ROLE_CARDS.find((card) => card.role === nextRole)?.title ?? nextRole}.`,
        'info'
      );
      return;
    }
    switchRole.mutate(nextRole, {
      onSuccess: () => {
        showToast(`Preview role updated to ${nextRole}`);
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

  const permissionMatrix = [
    {
      label: 'Manage employees & departments',
      allowed: permissions.canManageEmployees,
    },
    {
      label: 'Pin or delete any announcement',
      allowed: permissions.canPinAnnouncement,
    },
    {
      label: 'Post announcements & upload files',
      allowed: permissions.canCreateAnnouncement,
    },
    {
      label: 'Manage document categories',
      allowed: permissions.canManageDocumentCategories,
    },
    {
      label: 'View directory, notices & documents',
      allowed: true,
    },
  ];

  return (
    <div
      aria-label="Account Settings"
      className="flex flex-1 flex-col gap-4 p-4 sm:p-6 lg:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-fluid-title font-semibold tracking-tight text-[var(--text-primary)]">
            Settings
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Manage your TeamBoard profile, appearance preferences, and simulated
            RBAC access level.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={logoutMutation.isPending}
          onClick={() =>
            logoutMutation.mutate(undefined, {
              onSuccess: () => {
                showToast('Signed out of TeamBoard', 'info');
                navigate('/login', { replace: true });
              },
            })
          }
          className="h-9 rounded-full border-[var(--border-card)] bg-[var(--bg-card)] px-4 text-xs font-medium text-destructive hover:bg-destructive/10"
        >
          <LogOut className="mr-1.5 h-3.5 w-3.5" />
          <span>Sign out</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 items-start">
        {/* Left Column: Profile + Appearance */}
        <div className="xl:col-span-7 space-y-4">
          <section className="rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5">
            <div className="flex items-center gap-3.5 border-b border-[var(--border-subtle)] pb-4">
              <Avatar className="h-12 w-12">
                <AvatarImage
                  src={currentUser.profile?.avatarUrl ?? undefined}
                  alt={fullName}
                />
                <AvatarFallback className="bg-[var(--accent-blue)] text-sm font-semibold text-white">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h2 className="truncate font-display text-sm font-semibold text-[var(--text-primary)]">
                  {fullName}
                </h2>
                <p className="truncate text-xs text-[var(--text-secondary)]">
                  {currentUser.email} · {permissions.role}
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    First Name
                  </label>
                  <Input
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Last Name
                  </label>
                  <Input
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Job Title
                  </label>
                  <Input
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Phone
                  </label>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Department
                </label>
                <Select
                  value={departmentId}
                  onValueChange={(v) => {
                    if (v) setDepartmentId(v);
                  }}
                >
                  <SelectTrigger className="h-9 w-full rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 text-xs">
                    <SelectValue>
                      {departments.find((d) => d.id === departmentId)?.name ??
                        'Select department'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] text-xs">
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  disabled={updateProfile.isPending}
                  className="h-9 rounded-full bg-[var(--accent-blue)] px-5 text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
                >
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                  {updateProfile.isPending ? 'Saving...' : 'Save Profile'}
                </Button>
              </div>
            </form>
          </section>

          {/* Appearance */}
          <section className="rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5">
            <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Appearance
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Choose your preferred workspace surface theme.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition-colors ${
                  theme === 'dark'
                    ? 'border-[var(--accent-blue)] bg-[var(--accent-blue)]/10'
                    : 'border-[var(--border-card)] bg-[var(--bg-elevated)]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Moon className="h-4 w-4 text-[var(--accent-blue)]" />
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Obsidian Dark
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Low-glare charcoal
                    </p>
                  </div>
                </div>
                {theme === 'dark' && (
                  <Check className="h-4 w-4 text-[var(--accent-blue)]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition-colors ${
                  theme === 'light'
                    ? 'border-[var(--accent-blue)] bg-[var(--accent-blue)]/10'
                    : 'border-[var(--border-card)] bg-[var(--bg-elevated)]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Sun className="h-4 w-4 text-amber-500" />
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Alabaster Light
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Crisp daylight
                    </p>
                  </div>
                </div>
                {theme === 'light' && (
                  <Check className="h-4 w-4 text-[var(--accent-blue)]" />
                )}
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: RBAC Role Simulator */}
        <section className="xl:col-span-5 rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5">
          <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--accent-blue)]">
              <UserCog className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Simulated Role Access
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Test RBAC controls across every TeamBoard page
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {ROLE_CARDS.map((card) => {
              const active = permissions.role === card.role;
              const allowedRoles =
                currentUser.switchableRoles?.length
                  ? currentUser.switchableRoles
                  : currentUser.role === Role.ADMIN
                    ? [Role.ADMIN, Role.EMPLOYEE, Role.VIEWER]
                    : currentUser.role === Role.EMPLOYEE
                      ? [Role.EMPLOYEE, Role.VIEWER]
                      : [];
              const unauthorized = !allowedRoles.includes(card.role);
              return (
                <button
                  key={card.role}
                  type="button"
                  onClick={() => handleRoleSwitch(card.role)}
                  className={`relative flex w-full items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                    active
                      ? 'border-[var(--accent-blue)] bg-[var(--accent-blue)]/10'
                      : unauthorized
                        ? 'border-destructive/20 bg-destructive/5 opacity-60'
                      : 'border-[var(--border-card)] bg-[var(--bg-elevated)] hover:border-[var(--accent-blue)]/40'
                  }`}
                >
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {card.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      {card.description}
                    </p>
                  </div>
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      active
                        ? 'border-[var(--accent-blue)] bg-[var(--accent-blue)] text-white'
                        : 'border-[var(--border-card)]'
                    }`}
                  >
                    {active && <Check className="h-3 w-3" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
              <span>Active Permissions ({permissions.role})</span>
            </div>
            <ul className="space-y-2 text-xs">
              {permissionMatrix.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center justify-between gap-2"
                >
                  <span
                    className={
                      item.allowed
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)]'
                    }
                  >
                    {item.label}
                  </span>
                  {item.allowed ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#22C55E]" />
                  ) : (
                    <X className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}

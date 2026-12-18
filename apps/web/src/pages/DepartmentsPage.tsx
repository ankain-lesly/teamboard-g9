import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Crown,
  Megaphone,
  Network,
  Pencil,
  Plus,
  Users,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Skeleton } from '@/components/ui/skeleton';
import {
  useCreateDepartmentMutation,
  useDepartmentsQuery,
  useUpdateDepartmentMutation,
} from '@/lib/api/departments.api';
import { useInfiniteEmployeesQuery } from '@/lib/api/employees.api';
import { DepartmentWithCount, Role } from '@/lib/types';
import {
  useAnnouncementsFilterStore,
  useDirectoryFilterStore,
} from '../stores/usePageFiltersStore';
import { usePermissions } from '../stores/useSessionStore';
import { useUiStore } from '../stores/useUiStore';

export function DepartmentsPage() {
  const navigate = useNavigate();
  const { canManageDepartments } = usePermissions();
  const showToast = useUiStore((s) => s.showToast);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] =
    useState<DepartmentWithCount | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [headId, setHeadId] = useState('unassigned');
  const [formError, setFormError] = useState<string | null>(null);

  const { data: departmentsData, isLoading } = useDepartmentsQuery();
  const {
    data: employeesData,
    fetchNextPage: fetchMoreEmployees,
    hasNextPage: hasMoreEmployees,
    isFetchingNextPage: isLoadingMoreEmployees,
  } = useInfiniteEmployeesQuery({ isActive: true, perPage: 100 });
  const createDepartment = useCreateDepartmentMutation();
  const updateDepartment = useUpdateDepartmentMutation();

  const departments = departmentsData?.data ?? [];
  const loadedEmployees = useMemo(
    () =>
      (employeesData?.pages.flatMap((p) => p.data) ?? []).filter(
        (employee) => employee.user.role === Role.EMPLOYEE
      ),
    [employeesData]
  );
  const selectedHead = loadedEmployees.find(
    (employee) => employee.userId === headId
  );

  const totalMembers = departments.reduce(
    (sum, d) => sum + d.employeeCount,
    0
  );

  function handleOpenCreate() {
    setEditingDepartment(null);
    setName('');
    setDescription('');
    setHeadId('unassigned');
    setFormError(null);
    setDialogOpen(true);
  }

  function handleOpenEdit(department: DepartmentWithCount) {
    setEditingDepartment(department);
    setName(department.name);
    setDescription(department.description ?? '');
    setHeadId(department.headId ?? 'unassigned');
    setFormError(null);
    setDialogOpen(true);
  }

  function handleSaveDepartment(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Department name is required.');
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      headId: headId === 'unassigned' ? null : headId,
    };
    const onSuccess = () => {
      setDialogOpen(false);
      showToast(
        `${editingDepartment ? 'Updated' : 'Created'} department "${name.trim()}"`
      );
    };
    const onError = (err: Error) => {
      setFormError(err.message || 'Unable to save department.');
    };

    if (editingDepartment) {
      updateDepartment.mutate(
        { id: editingDepartment.id, payload },
        { onSuccess, onError }
      );
    } else {
      createDepartment.mutate(payload, { onSuccess, onError });
    }
  }

  function handleJumpToDirectory(departmentId: string) {
    useDirectoryFilterStore.getState().reset();
    useDirectoryFilterStore.getState().setDepartmentId(departmentId);
    navigate('/directory');
  }

  function handleJumpToAnnouncements(departmentId: string) {
    useAnnouncementsFilterStore.getState().reset();
    useAnnouncementsFilterStore.getState().setDepartmentId(departmentId);
    navigate('/announcements');
  }

  return (
    <div
      aria-label="Departments"
      className="flex flex-1 flex-col gap-4 p-4 sm:p-6 lg:p-7"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-fluid-title font-semibold tracking-tight text-[var(--text-primary)]">
            Departments
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
            {departments.length} teams · {totalMembers} active teammates
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/org-chart')}
            className="h-9 rounded-full border-[var(--border-card)] bg-[var(--bg-card)] px-3 text-xs"
          >
            <Network className="mr-1.5 h-3.5 w-3.5" />
            Org Chart
          </Button>
          {canManageDepartments && (
            <Button
              type="button"
              onClick={handleOpenCreate}
              className="h-9 rounded-full bg-[var(--accent-blue)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              New Department
            </Button>
          )}
        </div>
      </div>

      {/* Department Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5 space-y-3"
            >
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-8 w-28" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {departments.map((dept) => {
            const members = loadedEmployees
              .filter((e) => e.departmentId === dept.id && e.user.isActive)
              .slice(0, 4);

            return (
              <article
                key={dept.id}
                className="flex flex-col justify-between gap-4 rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--accent-blue)]">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <h2 className="truncate font-display text-sm font-semibold text-[var(--text-primary)]">
                        {dept.name}
                      </h2>
                    </div>
                    {canManageDepartments && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${dept.name}`}
                        onClick={() => handleOpenEdit(dept)}
                        className="shrink-0 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {dept.description ??
                      'Cross-functional operational unit within TeamBoard.'}
                  </p>

                  <p className="mt-3.5 text-xs font-medium text-[var(--text-muted)] tabular-nums">
                    {dept.employeeCount} active{' '}
                    {dept.employeeCount === 1 ? 'member' : 'members'} ·{' '}
                    {dept.announcementCount}{' '}
                    {dept.announcementCount === 1 ? 'notice' : 'notices'}
                  </p>

                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-[var(--bg-elevated)] px-2.5 py-2">
                    <Crown className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                    {dept.head ? (
                      <>
                        <Avatar className="h-7 w-7 shrink-0">
                          <AvatarImage
                            src={dept.head.avatarUrl ?? undefined}
                            alt={dept.head.fullName}
                          />
                          <AvatarFallback className="bg-[var(--accent-blue)] text-[9px] font-semibold text-white">
                            {dept.head.fullName
                              .split(' ')
                              .map((part) => part[0] ?? '')
                              .join('')
                              .slice(0, 2)
                              .toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-semibold text-[var(--text-primary)]">
                            {dept.head.fullName}
                          </p>
                          <p className="truncate text-[10px] text-[var(--text-muted)]">
                            Department Head · {dept.head.jobTitle ?? 'Team Lead'}
                          </p>
                        </div>
                      </>
                    ) : (
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Department Head · Unassigned
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3.5">
                  <div className="flex -space-x-2 overflow-hidden">
                    {members.length > 0 ? (
                      members.map((member) => {
                        const initials = `${member.firstName[0] ?? ''}${
                          member.lastName[0] ?? ''
                        }`.toUpperCase();
                        return (
                          <Avatar
                            key={member.id}
                            className="h-7 w-7 ring-2 ring-[var(--bg-card)]"
                          >
                            <AvatarImage
                              src={member.avatarUrl ?? undefined}
                              alt={`${member.firstName} ${member.lastName}`}
                            />
                            <AvatarFallback className="bg-[var(--bg-elevated)] text-[10px] font-semibold text-[var(--text-primary)]">
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                        );
                      })
                    ) : (
                      <span className="text-[11px] text-[var(--text-muted)]">
                        No assigned members yet
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleJumpToAnnouncements(dept.id)}
                      className="h-7 rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] px-2.5 text-[11px]"
                    >
                      <Megaphone className="mr-1 h-3 w-3" />
                      Notices
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleJumpToDirectory(dept.id)}
                      className="h-7 rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] px-2.5 text-[11px]"
                    >
                      <Users className="mr-1 h-3 w-3" />
                      Team
                      <ArrowRight className="ml-1 h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create/Edit Department Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 text-[var(--text-primary)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">
              {editingDepartment ? 'Edit Department' : 'Create Department'}
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--text-secondary)]">
              Add a new organizational team for employee directory and targeted
              announcements. Only admins can assign or remove a department head.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveDepartment} className="space-y-3.5 pt-1">
            {formError && (
              <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                {formError}
              </p>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Department Name
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Security & Compliance"
                className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Description (optional)
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Responsibilities, focus areas, and team scope..."
                className="w-full rounded-xl border border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/50"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Department Head
              </label>
              <Select
                value={headId}
                onValueChange={(value) => value && setHeadId(value)}
              >
                <SelectTrigger className="h-9 w-full rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 text-xs">
                  <SelectValue>
                    {headId === 'unassigned'
                      ? 'Unassigned'
                      : selectedHead
                        ? `${selectedHead.firstName} ${selectedHead.lastName}`
                        : 'Select an active employee'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] text-xs">
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {loadedEmployees.map((employee) => (
                    <SelectItem key={employee.userId} value={employee.userId}>
                      {employee.firstName} {employee.lastName} · {employee.user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {loadedEmployees.length === 0 && (
                <p className="text-[10px] text-[var(--text-muted)]">
                  No active employees are available to assign.
                </p>
              )}
              {hasMoreEmployees && (
                <Button
                  type="button"
                  variant="link"
                  disabled={isLoadingMoreEmployees}
                  onClick={() => fetchMoreEmployees()}
                  className="h-auto p-0 text-[10px]"
                >
                  {isLoadingMoreEmployees
                    ? 'Loading employees...'
                    : 'Load more eligible employees'}
                </Button>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createDepartment.isPending || updateDepartment.isPending}
                className="rounded-full bg-[var(--accent-blue)] text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
              >
                {createDepartment.isPending || updateDepartment.isPending
                  ? 'Saving...'
                  : editingDepartment
                    ? 'Save Changes'
                    : 'Create Team'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

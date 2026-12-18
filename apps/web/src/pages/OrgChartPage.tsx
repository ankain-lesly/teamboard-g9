import React, { useMemo, useState } from 'react';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Crown,
  Mail,
  Network,
  Phone,
  Search,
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
import { useDepartmentsQuery } from '@/lib/api/departments.api';
import { useInfiniteEmployeesQuery } from '@/lib/api/employees.api';
import { DepartmentWithCount, EmployeeWithRelations, Role } from '@/lib/types';
import { useSessionStore } from '../stores/useSessionStore';

interface ChartPerson {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  jobTitle: string | null;
  avatarUrl: string | null;
  departmentId: string | null;
  departmentName: string | null;
  phone: string | null;
}

function mapEmployeeToPerson(employee: EmployeeWithRelations): ChartPerson {
  return {
    id: employee.userId,
    fullName: `${employee.firstName} ${employee.lastName}`.trim(),
    email: employee.user.email,
    role: employee.user.role,
    jobTitle: employee.jobTitle,
    avatarUrl: employee.avatarUrl,
    departmentId: employee.departmentId,
    departmentName: employee.department.name,
    phone: employee.phone,
  };
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function matchesSearch(person: ChartPerson, query: string) {
  const value = query.trim().toLowerCase();
  return (
    !value ||
    person.fullName.toLowerCase().includes(value) ||
    person.email.toLowerCase().includes(value) ||
    (person.jobTitle?.toLowerCase().includes(value) ?? false) ||
    (person.departmentName?.toLowerCase().includes(value) ?? false)
  );
}

function roleLabel(role: Role) {
  if (role === Role.ADMIN) return 'Company Admin';
  if (role === Role.VIEWER) return 'Viewer';
  return 'Employee';
}

function PersonButton({
  person,
  onSelect,
  highlighted = false,
  departmentHead = false,
}: {
  person: ChartPerson;
  onSelect: () => void;
  highlighted?: boolean;
  departmentHead?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={
        departmentHead
          ? 'group flex min-w-0 w-full items-center gap-3 rounded-xl px-1 py-1.5 text-left transition-colors hover:bg-[var(--bg-elevated)]'
          : `flex min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition-colors hover:border-[var(--accent-blue)]/50 ${
              highlighted
                ? 'border-amber-400/40 bg-amber-400/5'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
            }`
      }
    >
      <Avatar
        className={
          departmentHead
            ? 'h-11 w-11 shrink-0 ring-2 ring-amber-400/40 ring-offset-2 ring-offset-[var(--bg-card)]'
            : 'h-10 w-10 shrink-0'
        }
      >
        <AvatarImage src={person.avatarUrl ?? undefined} alt={person.fullName} />
        <AvatarFallback
          className={
            departmentHead
              ? 'bg-amber-500 text-[11px] font-semibold text-slate-950'
              : 'bg-[var(--accent-blue)] text-[10px] font-semibold text-white'
          }
        >
          {getInitials(person.fullName)}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold text-[var(--text-primary)]">
          {person.fullName}
        </span>
        <span className="mt-0.5 block truncate text-[10px] text-[var(--text-secondary)]">
          {departmentHead
            ? `${person.jobTitle || 'Department Head'} · Department Head`
            : person.jobTitle || roleLabel(person.role)}
        </span>
        <span className="mt-0.5 block truncate text-[10px] text-[var(--text-muted)]">
          {person.email}
        </span>
      </span>
      {highlighted && (
        <span
          className={
            departmentHead
              ? 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-amber-500'
              : 'shrink-0'
          }
        >
          <Crown className="h-3.5 w-3.5" />
        </span>
      )}
    </button>
  );
}

function headToPerson(
  department: DepartmentWithCount,
  phone: string | null
): ChartPerson | null {
  if (!department.head) return null;

  return {
    id: department.head.id,
    fullName: department.head.fullName,
    email: department.head.email,
    role: Role.EMPLOYEE,
    jobTitle: department.head.jobTitle,
    avatarUrl: department.head.avatarUrl,
    departmentId: department.id,
    departmentName: department.name,
    phone,
  };
}

export function OrgChartPage() {
  const currentUser = useSessionStore((state) => state.currentUser);
  const departmentsQuery = useDepartmentsQuery();
  const employeesQuery = useInfiniteEmployeesQuery({
    isActive: true,
    perPage: 100,
  });
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [expandedDepartments, setExpandedDepartments] = useState<Set<string>>(
    new Set()
  );
  const [selectedPerson, setSelectedPerson] = useState<ChartPerson | null>(null);

  const departments = departmentsQuery.data?.data ?? [];
  const employees = useMemo(
    () => employeesQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [employeesQuery.data]
  );
  const people = useMemo(() => employees.map(mapEmployeeToPerson), [employees]);
  const peopleById = useMemo(
    () => new Map(people.map((person) => [person.id, person])),
    [people]
  );

  const leadership = useMemo(() => {
    const admins = people.filter(
      (person) => person.role === Role.ADMIN && matchesSearch(person, search)
    );
    if (
      currentUser.role === Role.ADMIN &&
      currentUser.id &&
      !admins.some((person) => person.id === currentUser.id)
    ) {
      const currentAdmin: ChartPerson = {
        id: currentUser.id,
        fullName: currentUser.profile
          ? `${currentUser.profile.firstName} ${currentUser.profile.lastName}`
          : currentUser.email,
        email: currentUser.email,
        role: Role.ADMIN,
        jobTitle: currentUser.profile?.jobTitle ?? null,
        avatarUrl: currentUser.profile?.avatarUrl ?? null,
        departmentId: currentUser.profile?.departmentId ?? null,
        departmentName: currentUser.profile?.department.name ?? null,
        phone: currentUser.profile?.phone ?? null,
      };
      if (matchesSearch(currentAdmin, search)) admins.unshift(currentAdmin);
    }
    return admins;
  }, [currentUser, people, search]);

  const visibleDepartments = useMemo(
    () =>
      departments.filter((department) => {
        if (
          departmentFilter !== 'all' &&
          department.id !== departmentFilter
        ) {
          return false;
        }

        if (!search.trim()) return true;
        const needle = search.toLowerCase();
        const headMatches =
          department.head?.fullName.toLowerCase().includes(needle) ||
          department.head?.email.toLowerCase().includes(needle) ||
          department.head?.jobTitle?.toLowerCase().includes(needle);
        const memberMatches = people.some(
          (person) =>
            person.departmentId === department.id &&
            matchesSearch(person, needle)
        );

        return (
          department.name.toLowerCase().includes(needle) ||
          Boolean(headMatches) ||
          memberMatches
        );
      }),
    [departmentFilter, departments, people, search]
  );

  function toggleDepartment(departmentId: string) {
    setExpandedDepartments((current) => {
      const next = new Set(current);
      if (next.has(departmentId)) next.delete(departmentId);
      else next.add(departmentId);
      return next;
    });
  }

  const isLoading = departmentsQuery.isLoading || employeesQuery.isLoading;
  const hasError = departmentsQuery.isError || employeesQuery.isError;

  return (
    <div
      aria-label="Organization chart"
      className="flex flex-1 flex-col gap-5 p-4 sm:p-6 lg:p-7"
    >
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Network className="h-5 w-5 text-[var(--accent-blue)]" />
            <h1 className="font-display text-fluid-title font-semibold tracking-tight text-[var(--text-primary)]">
              Organisation Chart
            </h1>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Explore company leadership, department heads, and team members.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative min-w-0 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <Input
              aria-label="Search people and departments"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search people or teams..."
              className="h-9 rounded-full border-[var(--border-card)] bg-[var(--bg-card)] pl-9 text-xs"
            />
          </div>
          <Select
            value={departmentFilter}
            onValueChange={(value) => value && setDepartmentFilter(value)}
          >
            <SelectTrigger
              aria-label="Filter organization chart by department"
              className="h-9 min-w-[170px] rounded-full border-[var(--border-card)] bg-[var(--bg-card)] px-3 text-xs"
            >
              <SelectValue>
                {departmentFilter === 'all'
                  ? 'All Departments'
                  : departments.find((department) => department.id === departmentFilter)
                      ?.name ?? 'Department'}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] text-xs">
              <SelectItem value="all">All Departments</SelectItem>
              {departments.map((department) => (
                <SelectItem key={department.id} value={department.id}>
                  {department.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </header>

      {isLoading ? (
        <div className="space-y-5">
          <Skeleton className="h-36 rounded-[20px]" />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className="h-56 rounded-[20px]" />
            ))}
          </div>
        </div>
      ) : hasError ? (
        <section className="rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-8 text-center">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            The organization chart could not be loaded.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              departmentsQuery.refetch();
              employeesQuery.refetch();
            }}
            className="mt-3 rounded-full text-xs"
          >
            Retry
          </Button>
        </section>
      ) : (
        <>
          <section
            aria-labelledby="company-leadership"
            className="rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-4 sm:p-5"
          >
            <div className="mb-4 flex items-center gap-2">
              <Crown className="h-4 w-4 text-amber-500" />
              <h2
                id="company-leadership"
                className="font-display text-sm font-semibold text-[var(--text-primary)]"
              >
                Company Leadership
              </h2>
              <span className="rounded-full bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] text-[var(--text-muted)]">
                {leadership.length} {leadership.length === 1 ? 'admin' : 'admins'}
              </span>
            </div>
            {leadership.length > 0 ? (
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {leadership.map((person) => (
                  <PersonButton
                    key={person.id}
                    person={person}
                    highlighted
                    onSelect={() => setSelectedPerson(person)}
                  />
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-[var(--bg-elevated)] px-3 py-4 text-xs text-[var(--text-muted)]">
                No leadership profiles match this search.
              </p>
            )}
          </section>

          <div className="mx-auto h-4 w-px bg-[var(--border-card)]" />

          <section aria-label="Departments and teams">
            {visibleDepartments.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleDepartments.map((department) => {
                  const isExpanded = expandedDepartments.has(department.id);
                  const departmentPeople = people.filter(
                    (person) =>
                      person.departmentId === department.id &&
                      matchesSearch(person, search)
                  );
                  const headPerson = headToPerson(
                    department,
                    peopleById.get(department.head?.id ?? '')?.phone ?? null
                  );
                  const otherMembers = departmentPeople.filter(
                    (person) => person.id !== department.head?.id
                  );

                  return (
                    <article
                      key={department.id}
                      className="flex flex-col rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-4 sm:p-5"
                    >
                      <header className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--accent-blue)]">
                            <Building2 className="h-4 w-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-display text-sm font-semibold text-[var(--text-primary)]">
                              {department.name}
                            </span>
                            <span className="mt-0.5 flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                              <Users className="h-3 w-3" />
                              {department.employeeCount} active{' '}
                              {department.employeeCount === 1 ? 'member' : 'members'}
                            </span>
                          </span>
                        </div>
                      </header>

                      <p className="mt-3 line-clamp-2 min-h-8 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                        {department.description ?? 'Team department'}
                      </p>

                      <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                        <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                          <Crown className="h-3 w-3" />
                          Department Head
                        </div>
                        {headPerson ? (
                          <PersonButton
                            person={headPerson}
                            highlighted
                            departmentHead
                            onSelect={() => setSelectedPerson(headPerson)}
                          />
                        ) : (
                          <p className="rounded-xl bg-[var(--bg-elevated)] px-3 py-2.5 text-xs text-[var(--text-muted)]">
                            Unassigned
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                        <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                          Team members
                          {search.trim() && ` · ${otherMembers.length} matches`}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-expanded={isExpanded}
                          onClick={() => toggleDepartment(department.id)}
                          className="h-7 rounded-full px-2 text-[11px]"
                        >
                          {isExpanded ? (
                            <>
                              Hide <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              Show <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </Button>
                      </div>

                      {isExpanded && (
                        <div className="mt-2 flex flex-col gap-2">
                          {otherMembers.length > 0 ? (
                            otherMembers.map((person) => (
                              <PersonButton
                                key={person.id}
                                person={person}
                                onSelect={() => setSelectedPerson(person)}
                              />
                            ))
                          ) : (
                            <p className="rounded-xl bg-[var(--bg-elevated)] px-3 py-3 text-[11px] text-[var(--text-muted)]">
                              {search.trim()
                                ? 'No team members match this search.'
                                : 'No other active members assigned.'}
                            </p>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-8 text-center">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  No departments found
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Adjust the department filter or search terms.
                </p>
              </div>
            )}
          </section>

          {employeesQuery.hasNextPage && (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                disabled={employeesQuery.isFetchingNextPage}
                onClick={() => employeesQuery.fetchNextPage()}
                className="rounded-full text-xs"
              >
                {employeesQuery.isFetchingNextPage
                  ? 'Loading people...'
                  : 'Load more people'}
              </Button>
            </div>
          )}
        </>
      )}

      <Dialog
        open={Boolean(selectedPerson)}
        onOpenChange={(open) => {
          if (!open) setSelectedPerson(null);
        }}
      >
        <DialogContent className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 text-[var(--text-primary)] sm:max-w-md">
          {selectedPerson && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-base font-semibold">
                  Profile
                </DialogTitle>
                <DialogDescription className="text-xs text-[var(--text-secondary)]">
                  TeamBoard directory details.
                </DialogDescription>
              </DialogHeader>
              <div className="flex items-center gap-3 rounded-2xl bg-[var(--bg-elevated)] p-3">
                <Avatar className="h-12 w-12">
                  <AvatarImage
                    src={selectedPerson.avatarUrl ?? undefined}
                    alt={selectedPerson.fullName}
                  />
                  <AvatarFallback className="bg-[var(--accent-blue)] text-xs font-semibold text-white">
                    {getInitials(selectedPerson.fullName)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {selectedPerson.fullName}
                  </p>
                  <p className="truncate text-xs text-[var(--text-secondary)]">
                    {selectedPerson.jobTitle || roleLabel(selectedPerson.role)}
                  </p>
                </div>
              </div>
              <dl className="space-y-3 text-xs">
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <dt className="sr-only">Email</dt>
                  <dd className="break-all">{selectedPerson.email}</dd>
                </div>
                {selectedPerson.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    <dt className="sr-only">Phone</dt>
                    <dd>{selectedPerson.phone}</dd>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <dt className="sr-only">Department</dt>
                  <dd>{selectedPerson.departmentName || 'Company Leadership'}</dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">
                    Access
                  </dt>
                  <dd className="mt-0.5 font-medium">
                    {roleLabel(selectedPerson.role)}
                  </dd>
                </div>
              </dl>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

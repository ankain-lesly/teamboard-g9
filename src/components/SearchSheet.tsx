import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  FileText,
  Megaphone,
  Search,
  Users,
  X,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useInfiniteAnnouncementsQuery } from '@/lib/api/announcements.api';
import { useDepartmentsQuery } from '@/lib/api/departments.api';
import { useInfiniteDocumentsQuery } from '@/lib/api/documents.api';
import { useInfiniteEmployeesQuery } from '@/lib/api/employees.api';
import {
  useAnnouncementsFilterStore,
  useDirectoryFilterStore,
  useDocumentsFilterStore,
} from '../stores/usePageFiltersStore';
import { useUiStore } from '../stores/useUiStore';

const QUICK_ROUTES = [
  { label: 'Overview', to: '/', hint: 'Executive dashboard' },
  { label: 'Directory', to: '/directory', hint: 'Search employees & roles' },
  {
    label: 'Announcements',
    to: '/announcements',
    hint: 'Company notice board',
  },
  { label: 'Documents', to: '/documents', hint: 'Shared policies & files' },
  { label: 'Departments', to: '/departments', hint: 'Teams & headcount' },
  { label: 'Feedback', to: '/feedback', hint: 'Submit workspace feedback' },
  { label: 'Settings', to: '/settings', hint: 'Profile & role simulator' },
];

export function SearchSheet() {
  const navigate = useNavigate();
  const open = useUiStore((s) => s.searchSheetOpen);
  const setOpen = useUiStore((s) => s.setSearchSheetOpen);
  const searchQuery = useUiStore((s) => s.globalSearchQuery);
  const setSearchQuery = useUiStore((s) => s.setGlobalSearchQuery);

  const q = searchQuery.trim().toLowerCase();

  const { data: employeesData } = useInfiniteEmployeesQuery({ search: q });
  const { data: announcementsData } = useInfiniteAnnouncementsQuery({
    search: q,
  });
  const { data: documentsData } = useInfiniteDocumentsQuery({ search: q });
  const { data: departmentsData } = useDepartmentsQuery();

  const employees = useMemo(
    () => (employeesData?.pages.flatMap((p) => p.data) ?? []).slice(0, 4),
    [employeesData]
  );

  const announcements = useMemo(
    () => (announcementsData?.pages.flatMap((p) => p.data) ?? []).slice(0, 3),
    [announcementsData]
  );

  const documents = useMemo(
    () => (documentsData?.pages.flatMap((p) => p.data) ?? []).slice(0, 4),
    [documentsData]
  );

  const departments = useMemo(() => {
    const list = departmentsData?.data ?? [];
    if (!q) return list.slice(0, 4);
    return list
      .filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          (d.description ?? '').toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [departmentsData, q]);

  const matchingRoutes = useMemo(() => {
    if (!q) return QUICK_ROUTES.slice(0, 4);
    return QUICK_ROUTES.filter(
      (r) =>
        r.label.toLowerCase().includes(q) || r.hint.toLowerCase().includes(q)
    );
  }, [q]);

  const hasResults =
    employees.length > 0 ||
    announcements.length > 0 ||
    documents.length > 0 ||
    departments.length > 0 ||
    matchingRoutes.length > 0;

  function goTo(path: string) {
    setOpen(false);
    navigate(path);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        className="flex w-full flex-col border-l border-[var(--border-card)] bg-[var(--bg-card)] p-0 text-[var(--text-primary)] sm:max-w-md"
      >
        <SheetHeader className="border-b border-[var(--border-subtle)] px-5 py-4">
          <SheetTitle className="text-base font-semibold text-[var(--text-primary)]">
            Search TeamBoard
          </SheetTitle>
          <SheetDescription className="text-xs text-[var(--text-secondary)]">
            Jump to employees, announcements, shared documents, or departments.
          </SheetDescription>
        </SheetHeader>

        <div className="border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <Input
              autoFocus
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search people, notices, files, teams..."
              aria-label="Search TeamBoard workspace"
              className="h-10 rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] pl-10 pr-9 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="absolute right-3 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {!hasResults ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No matches for &ldquo;{searchQuery}&rdquo;
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Try searching by teammate name, announcement title, or file name.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSearchQuery('')}
                className="mt-3 rounded-full"
              >
                Reset search
              </Button>
            </div>
          ) : (
            <>
              {/* Employees */}
              {employees.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <Users className="h-3.5 w-3.5" />
                      People
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        useDirectoryFilterStore.getState().setSearch(searchQuery);
                        goTo('/directory');
                      }}
                      className="text-[11px] font-medium text-[var(--accent-blue)] hover:underline"
                    >
                      View directory
                    </button>
                  </div>
                  <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3">
                    {employees.map((emp) => {
                      const name = `${emp.firstName} ${emp.lastName}`;
                      const initials = `${emp.firstName[0] ?? ''}${
                        emp.lastName[0] ?? ''
                      }`.toUpperCase();
                      return (
                        <button
                          key={emp.id}
                          type="button"
                          onClick={() => {
                            useDirectoryFilterStore.getState().reset();
                            useDirectoryFilterStore.getState().setSearch(name);
                            goTo('/directory');
                          }}
                          className="flex w-full items-center justify-between gap-2.5 py-2.5 text-left text-xs transition-colors hover:opacity-85"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar className="h-7 w-7 shrink-0">
                              <AvatarImage
                                src={emp.avatarUrl ?? undefined}
                                alt={name}
                              />
                              <AvatarFallback className="bg-[var(--accent-blue)]/15 text-[10px] font-semibold text-[var(--accent-blue)]">
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-[var(--text-primary)]">
                                {name}
                              </p>
                              <p className="truncate text-[11px] text-[var(--text-muted)]">
                                {emp.jobTitle} · {emp.department.name}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Announcements */}
              {announcements.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <Megaphone className="h-3.5 w-3.5" />
                      Announcements
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        useAnnouncementsFilterStore
                          .getState()
                          .setSearch(searchQuery);
                        goTo('/announcements');
                      }}
                      className="text-[11px] font-medium text-[var(--accent-blue)] hover:underline"
                    >
                      All notices
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {announcements.map((ann) => (
                      <button
                        key={ann.id}
                        type="button"
                        onClick={() => {
                          useAnnouncementsFilterStore.getState().reset();
                          useAnnouncementsFilterStore
                            .getState()
                            .setSearch(ann.title);
                          goTo('/announcements');
                        }}
                        className="flex w-full flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-left text-xs transition-colors hover:border-[var(--accent-blue)]/50"
                      >
                        <span className="truncate font-medium text-[var(--text-primary)]">
                          {ann.title}
                        </span>
                        <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                          {ann.department?.name ?? 'Company-Wide'} ·{' '}
                          {ann.isPinned ? 'Pinned' : 'Notice'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Documents */}
              {documents.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <FileText className="h-3.5 w-3.5" />
                      Documents
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        useDocumentsFilterStore.getState().setSearch(searchQuery);
                        goTo('/documents');
                      }}
                      className="text-[11px] font-medium text-[var(--accent-blue)] hover:underline"
                    >
                      All files
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {documents.map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => {
                          useDocumentsFilterStore.getState().reset();
                          useDocumentsFilterStore
                            .getState()
                            .setSearch(doc.title);
                          goTo('/documents');
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-left text-xs transition-colors hover:border-[var(--accent-blue)]/50"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[var(--text-primary)]">
                            {doc.title}
                          </p>
                          <p className="truncate text-[11px] text-[var(--text-muted)]">
                            {doc.category.name} · {doc.fileName}
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Departments */}
              {departments.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <Building2 className="h-3.5 w-3.5" />
                      Departments
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {departments.map((dept) => (
                      <button
                        key={dept.id}
                        type="button"
                        onClick={() => {
                          useDirectoryFilterStore.getState().reset();
                          useDirectoryFilterStore
                            .getState()
                            .setDepartmentId(dept.id);
                          goTo('/directory');
                        }}
                        className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-left text-xs transition-colors hover:border-[var(--accent-blue)]/50"
                      >
                        <span className="truncate font-medium text-[var(--text-primary)]">
                          {dept.name}
                        </span>
                        <span className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                          {dept.employeeCount} members
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Navigation */}
              {matchingRoutes.length > 0 && (
                <div>
                  <div className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                    Pages
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {matchingRoutes.map((route) => (
                      <button
                        key={route.to}
                        type="button"
                        onClick={() => goTo(route.to)}
                        className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-left text-xs transition-colors hover:border-[var(--accent-blue)]/50"
                      >
                        <span className="font-medium text-[var(--text-primary)]">
                          {route.label}
                        </span>
                        <span className="truncate text-[11px] text-[var(--text-muted)]">
                          {route.hint}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

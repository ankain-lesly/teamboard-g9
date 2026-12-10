import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  FileText,
  Megaphone,
  RotateCcw,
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
import { Skeleton } from '@/components/ui/skeleton';
import { SearchScope, useGlobalSearchQuery } from '@/lib/api/search.api';
import {
  useAnnouncementsFilterStore,
  useDirectoryFilterStore,
  useDocumentsFilterStore,
} from '../stores/usePageFiltersStore';
import { useUiStore } from '../stores/useUiStore';

const QUICK_ROUTES = [
  { label: 'Overview', to: '/', hint: 'Workspace analytics' },
  { label: 'Directory', to: '/directory', hint: 'Teammates & roles' },
  { label: 'Announcements', to: '/announcements', hint: 'Company notices' },
  { label: 'Documents', to: '/documents', hint: 'Shared policies & files' },
  { label: 'Departments', to: '/departments', hint: 'Teams & headcount' },
  { label: 'Feedback', to: '/feedback', hint: 'Workspace suggestions' },
  { label: 'Settings', to: '/settings', hint: 'Profile & theme' },
];

const SUGGESTED_QUERIES = ['Engineering', 'Pinned', 'Handbook', 'Operations'];

export function SearchSheet() {
  const navigate = useNavigate();
  const open = useUiStore((s) => s.searchSheetOpen);
  const setOpen = useUiStore((s) => s.setSearchSheetOpen);
  const searchQuery = useUiStore((s) => s.globalSearchQuery);
  const setSearchQuery = useUiStore((s) => s.setGlobalSearchQuery);

  const [scope, setScope] = useState<SearchScope>('all');
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery.trim());

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setDebouncedQuery('');
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedQuery(trimmed);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const {
    data: searchResponse,
    isLoading,
    isError,
    refetch,
  } = useGlobalSearchQuery(debouncedQuery, open);

  const results = searchResponse?.data;
  const employees = results?.employees ?? [];
  const announcements = results?.announcements ?? [];
  const documents = results?.documents ?? [];
  const departments = results?.departments ?? [];
  const totalCount = results?.totalCount ?? 0;

  const isSearching = debouncedQuery.length > 0;
  const isWaitingForDebounce =
    searchQuery.trim().length > 0 && searchQuery.trim() !== debouncedQuery;
  const showLoadingSkeleton =
    open && (isWaitingForDebounce || (isSearching && isLoading));

  function goTo(path: string) {
    setOpen(false);
    navigate(path);
  }

  function handleClear() {
    setSearchQuery('');
    setDebouncedQuery('');
    setScope('all');
  }

  const scopeTabs: Array<{ id: SearchScope; label: string; count: number }> = [
    { id: 'all', label: 'All', count: totalCount },
    { id: 'people', label: 'People', count: employees.length },
    { id: 'notices', label: 'Notices', count: announcements.length },
    { id: 'documents', label: 'Docs', count: documents.length },
    { id: 'departments', label: 'Teams', count: departments.length },
  ];

  const showPeople =
    (scope === 'all' || scope === 'people') && employees.length > 0;
  const showNotices =
    (scope === 'all' || scope === 'notices') && announcements.length > 0;
  const showDocuments =
    (scope === 'all' || scope === 'documents') && documents.length > 0;
  const showDepartments =
    (scope === 'all' || scope === 'departments') && departments.length > 0;

  const hasVisibleScopedResults =
    showPeople || showNotices || showDocuments || showDepartments;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        className="flex w-full flex-col border-l border-[var(--border-card)] bg-[var(--bg-card)] p-0 text-[var(--text-primary)] sm:max-w-md"
      >
        <SheetHeader className="border-b border-[var(--border-subtle)] px-5 py-4">
          <SheetTitle className="font-display text-base font-semibold text-[var(--text-primary)]">
            Search TeamBoard
          </SheetTitle>
          <SheetDescription className="text-xs text-[var(--text-secondary)]">
            Search across people, announcements, documents, and departments.
          </SheetDescription>
        </SheetHeader>

        {/* Search Input + Scope Tabs */}
        <div className="space-y-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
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
              className="h-10 rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] pl-10 pr-9 text-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear search query"
                className="absolute right-3 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {isSearching && (
            <div
              role="tablist"
              aria-label="Filter search results by module"
              className="flex flex-wrap items-center gap-1"
            >
              {scopeTabs.map((tab) => {
                const active = scope === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setScope(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#111318] text-white dark:bg-white dark:text-[#111215]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {!showLoadingSkeleton && (
                      <span className="opacity-70 tabular-nums">
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {!searchQuery.trim() ? (
            <>
              <div>
                <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                  Suggested searches
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_QUERIES.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setSearchQuery(term)}
                      className="rounded-full border border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-blue)] hover:text-[var(--text-primary)]"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                  Quick jump
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {QUICK_ROUTES.map((route) => (
                    <button
                      key={route.to}
                      type="button"
                      onClick={() => goTo(route.to)}
                      className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-left text-xs transition-colors hover:border-[var(--accent-blue)]/50"
                    >
                      <span className="font-medium text-[var(--text-primary)]">
                        {route.label}
                      </span>
                      <span className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                        {route.hint}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : showLoadingSkeleton ? (
            <div aria-label="Searching workspace" className="space-y-3">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
                >
                  <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-36 rounded" />
                    <Skeleton className="h-3 w-48 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 text-center">
              <p className="text-xs font-medium text-[var(--text-primary)]">
                Search request failed
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                className="mt-3 rounded-full text-xs"
              >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          ) : !hasVisibleScopedResults ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No matches for &ldquo;{debouncedQuery}&rdquo;
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {scope !== 'all'
                  ? 'Try switching back to All or adjust your search term.'
                  : 'Try searching by teammate name, announcement title, or file name.'}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={scope !== 'all' ? () => setScope('all') : handleClear}
                className="mt-3 rounded-full text-xs"
              >
                {scope !== 'all' ? 'Show all categories' : 'Reset search'}
              </Button>
            </div>
          ) : (
            <>
              {showPeople && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <Users className="h-3.5 w-3.5" />
                      People
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        useDirectoryFilterStore.getState().reset();
                        useDirectoryFilterStore
                          .getState()
                          .setSearch(debouncedQuery);
                        goTo('/directory');
                      }}
                      className="text-[11px] font-medium text-[var(--accent-blue)] hover:underline"
                    >
                      Open in Directory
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
                                referrerPolicy="no-referrer"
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

              {showNotices && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <Megaphone className="h-3.5 w-3.5" />
                      Announcements
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        useAnnouncementsFilterStore.getState().reset();
                        useAnnouncementsFilterStore
                          .getState()
                          .setSearch(debouncedQuery);
                        goTo('/announcements');
                      }}
                      className="text-[11px] font-medium text-[var(--accent-blue)] hover:underline"
                    >
                      Open in Notices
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
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-left text-xs transition-colors hover:border-[var(--accent-blue)]/50"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[var(--text-primary)]">
                            {ann.title}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                            {ann.department?.name ?? 'Company-Wide'} ·{' '}
                            {ann.isPinned ? 'Pinned' : 'Notice'}
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {showDocuments && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <FileText className="h-3.5 w-3.5" />
                      Documents
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        useDocumentsFilterStore.getState().reset();
                        useDocumentsFilterStore
                          .getState()
                          .setSearch(debouncedQuery);
                        goTo('/documents');
                      }}
                      className="text-[11px] font-medium text-[var(--accent-blue)] hover:underline"
                    >
                      Open in Documents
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
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-left text-xs transition-colors hover:border-[var(--accent-blue)]/50"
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

              {showDepartments && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <Building2 className="h-3.5 w-3.5" />
                      Departments
                    </span>
                    <button
                      type="button"
                      onClick={() => goTo('/departments')}
                      className="text-[11px] font-medium text-[var(--accent-blue)] hover:underline"
                    >
                      All departments
                    </button>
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
                        className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-left text-xs transition-colors hover:border-[var(--accent-blue)]/50"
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
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

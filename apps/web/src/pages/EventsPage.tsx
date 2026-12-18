import React, { useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Clock3,
  Loader2,
  MapPin,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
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
  useCreateEventMutation,
  useDeleteEventMutation,
  useEventsQuery,
  useToggleEventRsvpMutation,
} from '@/lib/api/events.api';
import { useDepartmentsQuery } from '@/lib/api/departments.api';
import { CompanyEvent, EventFilter } from '@/lib/types';
import { usePermissions } from '../stores/useSessionStore';
import { useUiStore } from '../stores/useUiStore';

function formatEventDate(iso: string) {
  const date = new Date(iso);

  return {
    month: date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
    day: date.toLocaleDateString('en-US', { day: 'numeric' }),
    weekday: date.toLocaleDateString('en-US', { weekday: 'long' }),
  };
}

function formatEventTime(event: CompanyEvent) {
  const options: Intl.DateTimeFormatOptions = {
    hour: 'numeric',
    minute: '2-digit',
  };
  const start = new Date(event.startsAt).toLocaleTimeString('en-US', options);

  if (!event.endsAt) return start;

  const end = new Date(event.endsAt).toLocaleTimeString('en-US', options);
  return `${start} – ${end}`;
}

export function EventsPage() {
  const { isViewer, canCreateEvents } = usePermissions();
  const showToast = useUiStore((state) => state.showToast);
  const [filter, setFilter] = useState<EventFilter>('upcoming');
  const [departmentId, setDepartmentId] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [expandedAttendees, setExpandedAttendees] = useState<Set<string>>(
    new Set()
  );

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [eventDepartmentId, setEventDepartmentId] = useState('company-wide');

  const departmentsQuery = useDepartmentsQuery();
  const departments = departmentsQuery.data?.data ?? [];
  const eventsQuery = useEventsQuery({
    filter,
    departmentId,
    search,
    page,
    perPage: 20,
  });
  const events = eventsQuery.data?.data ?? [];

  const createEvent = useCreateEventMutation();
  const deleteEvent = useDeleteEventMutation();
  const rsvpMutation = useToggleEventRsvpMutation();

  function changeFilter(nextFilter: EventFilter) {
    setFilter(nextFilter);
    setPage(1);
  }

  function handleCreateEvent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!title.trim() || !startsAt) {
      setFormError('Event title and start time are required.');
      return;
    }

    const startDate = new Date(startsAt);
    const endDate = endsAt ? new Date(endsAt) : null;

    if (Number.isNaN(startDate.getTime()) || (endDate && endDate < startDate)) {
      setFormError('The end time must be after the start time.');
      return;
    }

    createEvent.mutate(
      {
        title,
        description: description || null,
        location: location || null,
        startsAt: startDate.toISOString(),
        endsAt: endDate?.toISOString() ?? null,
        departmentId:
          eventDepartmentId === 'company-wide' ? null : eventDepartmentId,
      },
      {
        onSuccess: () => {
          setCreateOpen(false);
          setTitle('');
          setDescription('');
          setLocation('');
          setStartsAt('');
          setEndsAt('');
          setEventDepartmentId('company-wide');
          showToast('Event added to the company calendar');
        },
        onError: (error) => {
          setFormError(
            error instanceof Error ? error.message : 'Unable to create event.'
          );
        },
      }
    );
  }

  function handleRsvp(event: CompanyEvent) {
    rsvpMutation.mutate(
      {
        id: event.id,
        status: event.isGoing ? 'not_going' : 'going',
      },
      {
        onError: (error) => {
          showToast(
            error instanceof Error ? error.message : 'Unable to update RSVP.',
            'info'
          );
        },
      }
    );
  }

  function toggleAttendees(eventId: string) {
    setExpandedAttendees((current) => {
      const next = new Set(current);
      if (next.has(eventId)) next.delete(eventId);
      else next.add(eventId);
      return next;
    });
  }

  function handleDelete(event: CompanyEvent) {
    deleteEvent.mutate(event.id, {
      onSuccess: () => showToast('Event deleted', 'info'),
      onError: (error) => {
        showToast(
          error instanceof Error ? error.message : 'Unable to delete event.',
          'info'
        );
      },
    });
  }

  return (
    <div
      aria-label="Events and Company Calendar"
      className="flex flex-1 flex-col gap-4 p-4 sm:p-6 lg:p-7"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-fluid-title font-semibold tracking-tight text-[var(--text-primary)]">
            Events &amp; Company Calendar
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Company meetings, milestones, and team gatherings.
          </p>
        </div>
        {canCreateEvents && (
          <Button
            type="button"
            onClick={() => {
              setFormError(null);
              setCreateOpen(true);
            }}
            className="h-9 self-start rounded-full bg-[var(--accent-blue)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)] sm:self-auto"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            New Event
          </Button>
        )}
      </header>

      <section
        aria-label="Event filters"
        className="flex flex-col gap-3 rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-4 lg:flex-row lg:items-center"
      >
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <Input
            aria-label="Search events"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search events..."
            className="h-9 rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] pl-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            aria-label="Event date filter"
            className="inline-flex h-9 items-center rounded-full border border-[var(--border-card)] bg-[var(--bg-elevated)] p-0.5"
          >
            {(['upcoming', 'past', 'all'] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => changeFilter(value)}
                className={`h-8 rounded-full px-3 text-xs font-medium capitalize transition-colors ${
                  filter === value
                    ? 'bg-[var(--accent-blue)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {value}
              </button>
            ))}
          </div>

          <Select
            value={departmentId}
            onValueChange={(value) => {
              if (value) {
                setDepartmentId(value);
                setPage(1);
              }
            }}
          >
            <SelectTrigger
              aria-label="Filter by department"
              className="h-9 min-w-[160px] rounded-full border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 text-xs"
            >
              <SelectValue>
                {departmentId === 'all'
                  ? 'All Departments'
                  : departmentId === 'company-wide'
                    ? 'Company-Wide'
                    : departments.find((department) => department.id === departmentId)?.name ??
                      'Department'}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] text-xs">
              <SelectItem value="all">All Departments</SelectItem>
              <SelectItem value="company-wide">Company-Wide</SelectItem>
              {departments.map((department) => (
                <SelectItem key={department.id} value={department.id}>
                  {department.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      {eventsQuery.isLoading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="flex gap-4 rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-5"
            >
              <Skeleton className="h-16 w-14 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : eventsQuery.isError ? (
        <div className="rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-8 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            Unable to load events
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => eventsQuery.refetch()}
            className="mt-3 rounded-full text-xs"
          >
            Try again
          </Button>
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-10 text-center">
          <CalendarDays className="h-9 w-9 text-[var(--text-muted)]" />
          <h2 className="mt-3 font-display text-sm font-semibold text-[var(--text-primary)]">
            No events found
          </h2>
          <p className="mt-1 max-w-sm text-xs text-[var(--text-secondary)]">
            Try another filter, or create an event for your team.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {events.map((event) => {
            const date = formatEventDate(event.startsAt);
            const canDelete = event.canManage;
            const attendeesExpanded = expandedAttendees.has(event.id);

            return (
              <article
                key={event.id}
                className={`relative flex min-w-0 gap-4 overflow-hidden rounded-[20px] border bg-[var(--bg-card)] p-4 transition-colors sm:p-5 ${
                  event.isAssignedToMe || event.isCreatedByMe
                    ? 'border-[var(--accent-blue)]/60 ring-1 ring-[var(--accent-blue)]/15'
                    : 'border-[var(--border-card)] hover:border-[var(--accent-blue)]/40'
                }`}
              >
                {(event.isAssignedToMe || event.isCreatedByMe) && (
                  <span
                    aria-label={
                      event.isCreatedByMe
                        ? 'Created by you'
                        : 'Assigned to you'
                    }
                    className="absolute right-0 top-0 h-16 w-16 overflow-hidden"
                  >
                    <span className="absolute right-[-29px] top-[10px] h-5 w-[90px] rotate-45 bg-[var(--accent-blue)]" />
                  </span>
                )}
                <div className="flex h-[68px] w-[58px] shrink-0 flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                  <span className="text-[10px] font-bold tracking-wide text-[var(--accent-blue)]">
                    {date.month}
                  </span>
                  <span className="font-display text-2xl font-semibold leading-tight text-[var(--text-primary)]">
                    {date.day}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {(event.isAssignedToMe || event.isCreatedByMe) && (
                        <span className="mb-1 inline-flex items-center rounded-full border border-[var(--accent-blue)]/30 bg-[var(--accent-blue)]/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[var(--accent-blue)]">
                          {event.isCreatedByMe ? 'Created by you' : 'Assigned to you'}
                        </span>
                      )}
                      <p className="text-[11px] font-medium text-[var(--text-muted)]">
                        {date.weekday}
                        {event.department && ` · ${event.department.name}`}
                        {!event.department && ' · Company-Wide'}
                      </p>
                      <h2 className="mt-0.5 truncate font-display text-sm font-semibold text-[var(--text-primary)]">
                        {event.title}
                      </h2>
                    </div>
                    {canDelete && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${event.title}`}
                        disabled={deleteEvent.isPending}
                        onClick={() => handleDelete(event)}
                        className="shrink-0 rounded-full text-[var(--text-muted)] hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>

                  {event.description && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {event.description}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1">
                      <Clock3 className="h-3 w-3 text-[var(--text-muted)]" />
                      {formatEventTime(event)}
                    </span>
                    {event.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-[var(--text-muted)]" />
                        <span className="max-w-40 truncate">{event.location}</span>
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                      <Users className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                      <span className="tabular-nums">{event.attendeesCount}</span>
                      <span>attending</span>
                      <span className="truncate">· {event.creator.fullName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {event.canViewAttendees && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleAttendees(event.id)}
                          className="h-7 rounded-full px-2 text-[11px]"
                        >
                          <Users className="h-3 w-3" />
                          Attendees
                          {attendeesExpanded ? (
                            <ChevronUp className="h-3 w-3" />
                          ) : (
                            <ChevronDown className="h-3 w-3" />
                          )}
                        </Button>
                      )}
                      {!isViewer && (
                        <Button
                          type="button"
                          variant={event.isGoing ? 'secondary' : 'outline'}
                          size="sm"
                          disabled={rsvpMutation.isPending}
                          onClick={() => handleRsvp(event)}
                          className="rounded-full text-[11px]"
                        >
                          {rsvpMutation.isPending && (
                            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                          )}
                          {event.isGoing ? 'Cancel RSVP' : 'Going'}
                        </Button>
                      )}
                    </div>
                  </div>
                  {attendeesExpanded && event.canViewAttendees && (
                    <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                          Going
                        </p>
                        <span className="text-[10px] tabular-nums text-[var(--text-muted)]">
                          {event.attendees.length}
                        </span>
                      </div>
                      {event.attendees.length > 0 ? (
                        <ul className="grid gap-1.5 sm:grid-cols-2">
                          {event.attendees.map((attendee) => (
                            <li
                              key={attendee.id}
                              className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-2"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-[11px] font-semibold text-[var(--text-primary)]">
                                  {attendee.fullName}
                                </p>
                                <p className="truncate text-[9.5px] text-[var(--text-muted)]">
                                  {attendee.email}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-full bg-emerald-400/10 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700 dark:text-emerald-400">
                                Going
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[11px] text-[var(--text-muted)]">
                          No attendees have marked themselves as going.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!eventsQuery.isLoading &&
        !eventsQuery.isError &&
        (eventsQuery.data?.meta.totalPages ?? 1) > 1 && (
          <nav
            aria-label="Event pages"
            className="flex items-center justify-between py-2 text-xs text-[var(--text-secondary)]"
          >
            <span>
              Page {eventsQuery.data?.meta.page} of{' '}
              {eventsQuery.data?.meta.totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="rounded-full"
              >
                <ChevronLeft />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= (eventsQuery.data?.meta.totalPages ?? 1)}
                onClick={() => setPage((value) => value + 1)}
                className="rounded-full"
              >
                Next
                <ChevronRight />
              </Button>
            </div>
          </nav>
        )}

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setFormError(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 text-[var(--text-primary)] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-semibold">
              New Event
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--text-secondary)]">
              Add a meeting or milestone to the company calendar.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateEvent} className="space-y-3.5 pt-1">
            {formError && (
              <p
                role="alert"
                className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
              >
                {formError}
              </p>
            )}

            <div className="space-y-1">
              <label
                htmlFor="event-title"
                className="text-[11px] font-medium text-[var(--text-secondary)]"
              >
                Event title
              </label>
              <Input
                id="event-title"
                required
                maxLength={160}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g., Company Town Hall"
                className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-xs"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="event-starts-at"
                  className="text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  Starts
                </label>
                <Input
                  id="event-starts-at"
                  type="datetime-local"
                  required
                  value={startsAt}
                  onChange={(event) => setStartsAt(event.target.value)}
                  className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-xs"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="event-ends-at"
                  className="text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  Ends (optional)
                </label>
                <Input
                  id="event-ends-at"
                  type="datetime-local"
                  min={startsAt || undefined}
                  value={endsAt}
                  onChange={(event) => setEndsAt(event.target.value)}
                  className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                Department
              </label>
              <Select
                value={eventDepartmentId}
                onValueChange={(value) => {
                  if (value) setEventDepartmentId(value);
                }}
              >
                <SelectTrigger className="h-9 w-full rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 text-xs">
                  <SelectValue>
                    {eventDepartmentId === 'company-wide'
                      ? 'Company-Wide'
                      : departments.find(
                          (department) => department.id === eventDepartmentId
                        )?.name ?? 'Department'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] text-xs">
                  <SelectItem value="company-wide">Company-Wide</SelectItem>
                  {departments.map((department) => (
                    <SelectItem key={department.id} value={department.id}>
                      {department.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="event-location"
                className="text-[11px] font-medium text-[var(--text-secondary)]"
              >
                Location (optional)
              </label>
              <Input
                id="event-location"
                maxLength={255}
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="Room or meeting link"
                className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-elevated)] text-xs"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="event-description"
                className="text-[11px] font-medium text-[var(--text-secondary)]"
              >
                Description (optional)
              </label>
              <textarea
                id="event-description"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Add any useful details..."
                className="w-full rounded-xl border border-[var(--border-card)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/50"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
                className="rounded-full text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createEvent.isPending}
                className="rounded-full bg-[var(--accent-blue)] text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
              >
                {createEvent.isPending ? 'Creating...' : 'Create Event'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

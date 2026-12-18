import { Link } from 'react-router-dom';
import { CalendarDays, Clock3, MapPin, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useEventsQuery, useToggleEventRsvpMutation } from '@/lib/api/events.api';
import { CompanyEvent } from '@/lib/types';
import { usePermissions } from '../stores/useSessionStore';
import { useUiStore } from '../stores/useUiStore';

function formatStartTime(event: CompanyEvent) {
  const date = new Date(event.startsAt);
  return `${date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })} · ${date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })}`;
}

export function UpcomingEventsCard() {
  const { isViewer } = usePermissions();
  const showToast = useUiStore((state) => state.showToast);
  const eventsQuery = useEventsQuery({ filter: 'upcoming', perPage: 3 });
  const rsvpMutation = useToggleEventRsvpMutation();
  const events = eventsQuery.data?.data ?? [];

  return (
    <section className="flex flex-col rounded-[20px] border border-[var(--border-card)] bg-[var(--bg-card)] p-4 sm:p-5">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[var(--accent-blue)]" />
          <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
            Upcoming Events
          </h2>
        </div>
        <Link
          to="/events"
          className="text-[11px] font-medium text-[var(--accent-blue)] hover:underline"
        >
          View all
        </Link>
      </header>

      {eventsQuery.isLoading ? (
        <div className="mt-4 space-y-3" aria-label="Loading upcoming events">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-12 animate-pulse rounded-xl bg-[var(--bg-elevated)]"
            />
          ))}
        </div>
      ) : eventsQuery.isError ? (
        <div className="mt-4 rounded-xl bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]">
          <p>Upcoming events are unavailable.</p>
          <Button
            type="button"
            variant="link"
            onClick={() => eventsQuery.refetch()}
            className="mt-1 h-auto p-0 text-xs"
          >
            Try again
          </Button>
        </div>
      ) : events.length === 0 ? (
        <div className="mt-4 rounded-xl bg-[var(--bg-elevated)] px-3 py-5 text-center">
          <p className="text-xs font-medium text-[var(--text-primary)]">
            No upcoming events
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            New company events will appear here.
          </p>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-[var(--border-subtle)]">
          {events.map((event) => (
            <li key={event.id} className="py-3 first:pt-1 last:pb-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {event.title}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-[10px] text-[var(--text-secondary)]">
                    <Clock3 className="h-3 w-3 shrink-0" />
                    {formatStartTime(event)}
                  </p>
                  {event.location && (
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-[var(--text-muted)]">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {event.location}
                    </p>
                  )}
                  <p className="mt-1 flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                    <Users className="h-3 w-3" />
                    {event.attendeesCount} going
                  </p>
                </div>
                {!isViewer && (
                  <Button
                    type="button"
                    variant={event.isGoing ? 'secondary' : 'outline'}
                    size="xs"
                    disabled={rsvpMutation.isPending}
                    onClick={() =>
                      rsvpMutation.mutate(
                        {
                          id: event.id,
                          status: event.isGoing ? 'not_going' : 'going',
                        },
                        {
                          onError: (error) =>
                            showToast(
                              error instanceof Error
                                ? error.message
                                : 'Unable to update RSVP.',
                              'info'
                            ),
                        }
                      )
                    }
                    className="mt-0.5 rounded-full"
                  >
                    {event.isGoing ? 'Going' : 'RSVP'}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

# Events and RSVPs

TeamBoard events use ULIDs and support company-wide or department-scoped
scheduling.

## Event Fields

| Field | Type | Notes |
| :--- | :--- | :--- |
| `title` | string | Required; maximum 160 characters |
| `description` | text | Optional |
| `location` | string | Optional; maximum 255 characters |
| `starts_at` | datetime | Required |
| `ends_at` | datetime | Optional; cannot precede `starts_at` |
| `department_id` | ULID | Optional; null creates a company-wide event |
| `created_by_id` | ULID | Set from the authenticated creator |

## API Operations

- `GET /api/v1/events` lists upcoming, past, or all events.
- `POST /api/v1/events` creates an event.
- `GET /api/v1/events/{event}` retrieves event details.
- `PATCH /api/v1/events/{event}` partially updates event fields.
- `PUT /api/v1/events/{event}` is also routed to event update validation.
- `DELETE /api/v1/events/{event}` removes an event.
- `POST /api/v1/events/{event}/rsvp` sets the current user's attendance status.

Patch requests must include only the fields they change. Null values are valid
for optional text, location, end time, and department fields.

## RSVP Behavior

RSVP records are unique per event and user. The supported status values are
`going` and `not_going`. The event resource reports:

- `attendees_count`: number currently marked as going
- `is_going`: whether the authenticated user is going
- `is_assigned_to_me`: whether the user is marked as going
- `is_created_by_me`: whether the user created the event

The attendee list is returned only to authorized users. See
[the RBAC specification](rbac.md).

## Seeded Events

`TeamBoardSeeder` creates upcoming and past examples for company-wide and
department-scoped schedules. It also adds deterministic going and not-going
RSVP data and assigns selected events to the demo admin account.

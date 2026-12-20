# Database Guide

TeamBoard uses PostgreSQL in development and production. PHPUnit uses an
in-memory SQLite database.

## Identifier Strategy

User and domain records use ULIDs. Foreign keys use `foreignUlid` so related
routes and resource payloads remain consistent with the REST API.

## Event Tables

The event feature uses two existing additive domain tables:

- `events`
- `event_rsvps`

`events.department_id` is nullable for company-wide events and uses
`nullOnDelete`. `events.created_by_id` uses `cascadeOnDelete`.

`event_rsvps` has a unique constraint across `event_id` and `user_id`. The
`status` column defaults to `going`.

## Migrations

The event migrations were already introduced before this documentation update.
No additional event or RSVP migration is required.

For a local PostgreSQL setup:

```bash
cd apps/api
php artisan migrate:fresh --seed
```

For a production environment, run migrations explicitly:

```bash
php artisan migrate --force
```

Never run `migrate:fresh` against production data.

## Testing

Feature tests replace the database with an in-memory SQLite schema and then
run seeders and HTTP assertions:

```bash
cd apps/api
php artisan test
```

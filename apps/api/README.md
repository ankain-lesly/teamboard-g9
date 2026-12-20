# TeamBoard API (`apps/api`)

RESTful backend API for TeamBoard built with **Laravel 13**, **PHP 8.4+**, **Laravel Sanctum**, and **PostgreSQL**.

## Architecture & Conventions

- **API Prefix:** `/api/v1` (configured in `bootstrap/app.php`)
- **Primary & Foreign Keys:** **ULIDs** (`HasUlids`, `$table->ulid('id')->primary()`, `foreignUlid()`, `ulidMorphs('tokenable')`) across all domain models and Sanctum tokens.
- **Database:** PostgreSQL (`pgsql`) in development/production; SQLite `:memory:` for PHPUnit tests (`phpunit.xml`).
- **Authentication:** Laravel Sanctum Bearer tokens with `is_active` account enforcement on login.
- **Validation & Serialization:** FormRequests in `app/Http/Requests/Api/V1/`, API Resources in `app/Http/Resources/Api/V1/`, and `App\Http\Responses\ApiResponse` for auth/dashboard/error envelopes.

## Domain Models

- `User` (`id` ULID, `username`, `email`, `password`, `role` via `App\Enums\UserRole`, `is_active`)
- `Department` (`name`, `description`)
- `EmployeeProfile` (`user_id`, `department_id`, `first_name`, `last_name`, `job_title`, `phone`, `avatar_url`)
- `Announcement` (`title`, `content`, `is_pinned`, `author_id`, `department_id`)
- `DocumentCategory` (`name`)
- `Document` (`title`, `file_name`, `file_url`, `mime_type`, `file_size`, `category_id`, `uploaded_by_id`) — metadata-only JSON (client/object storage handles binary upload).
- `Event` (`title`, `description`, `location`, `starts_at`, `ends_at`, `department_id`, `created_by_id`)
- `EventRsvp` (`event_id`, `user_id`, `status`)

## RBAC & Ownership

Roles (`App\Enums\UserRole`): `admin`, `employee`, `viewer`.

- **Gates** (`app/Providers/AppServiceProvider.php`): `employee:manage`, `employee:view`, `announcement:create`, `announcement:delete_any`, `announcement:pin`, `document:upload`, `document:delete_any`.
- **Policies**:
  - `AnnouncementPolicy`: Admins or the announcement author can `update` / `delete`; only Admins can `pin`.
  - `DocumentPolicy`: Admins or the uploader can `delete`.
- **Viewers**: Read-only access to announcements, documents, departments, document categories, and dashboard stats; blocked from `/employees` and all write endpoints.

## Key Endpoints (`/api/v1`)

| Group | Endpoints |
| :--- | :--- |
| **Auth** | `POST /auth/register`, `POST /auth/admin/register`, `POST /auth/login`, `POST /auth/admin/login`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/me`, `POST /auth/logout` |
| **Dashboard** | `GET /dashboard/stats` |
| **Employees** | `GET/POST /employees`, `GET/PUT/PATCH/DELETE /employees/{employee}` |
| **Departments** | `GET/POST /departments` |
| **Announcements** | `GET/POST /announcements`, `GET/PUT/PATCH/DELETE /announcements/{announcement}`, `PATCH /announcements/{announcement}/pin` |
| **Documents** | `GET/POST /documents`, `GET/DELETE /documents/{document}` |
| **Document Categories** | `GET/POST /document-categories` |
| **Events** | `GET/POST /events`, `GET/PATCH/DELETE /events/{event}`, `POST /events/{event}/rsvp` |

Event updates accept partial payloads. `ends_at`, when supplied, must be equal
to or later than `starts_at`. For attendee visibility and role rules, see
[the RBAC specification](../../docs/rbac.md) and
[the event and RSVP guide](../../docs/events.md).

## Local Development Setup

```bash
cd apps/api
composer install
cp .env.example .env
php artisan key:generate
```

Configure your PostgreSQL connection in `.env` (`DB_CONNECTION=pgsql`, `DB_HOST=127.0.0.1`, `DB_PORT=5432`, `DB_DATABASE=db_teamboard`, `DB_USERNAME=postgres`, `DB_PASSWORD=...`), then run:

```bash
php artisan migrate:fresh --seed
php artisan serve --host=127.0.0.1 --port=8000
```

## Testing

```bash
cd apps/api
php artisan test
```

Feature test suites cover Auth, Employees, Departments & Categories, Announcements, Documents, Feedback, Dashboard stats, RBAC/ownership policies, Viewer read-only guard, and idempotent database seeding.

## Author & Repository

- **Author:** Ankain Lesly ([@ankain-lesly](https://github.com/ankain-lesly))
- **Repository:** [https://github.com/ankain-lesly/teamboard-g9](https://github.com/ankain-lesly/teamboard-g9)

### Participants

| Name | Matriculation Number |
| :--- | :--- |
| Ankain Lesly Chuo | `UBa25PP236` |
| Chung Collins Ngveme | `UBa25PP223` |
| Anye Wencelaus Tamasang | `UBa25PP234` |
| Vuyof Bless Shwenyingong | `UBa25PP159` |
| Cho Blaise Walla | `UBa25PP224` |

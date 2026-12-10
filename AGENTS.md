# AGENTS.md — TeamBoard

Guidance for AI coding agents working in the **TeamBoard** monorepo.

## Repository Map

| Path | Stack | Purpose |
| :--- | :--- | :--- |
| `apps/api/` | Laravel 13, PHP 8.4+, Sanctum, PostgreSQL | REST API (`/api/v1`), RBAC, ULID domain models, seeders, PHPUnit feature tests |
| `apps/web/` | React 19, Vite 8, TypeScript, Tailwind CSS v4, React Router v7, TanStack Query, Zustand | TeamBoard Web UI (dev server on port `3000`) |
| `docs/` | Markdown | Domain & permission specifications (`docs/rbac.md`) |
| `.agents/rules/` | Markdown | Persistent agent rules for this repository |

## Common Commands

### Backend (`apps/api`)
```bash
cd apps/api
php artisan test                          # Run full PHPUnit suite (SQLite :memory:)
php artisan route:list                    # Inspect registered API routes
php artisan migrate:fresh --seed          # Reset and seed PostgreSQL (db_teamboard)
php artisan serve --host=127.0.0.1 --port=8000
```

> **Windows Environment Note:** Ensure PHP `>= 8.4` with `pdo_pgsql` and `pgsql` enabled is used (do not use `herd-lite`'s single-binary PHP for PostgreSQL). If Git HTTPS fails with `SEC_E_UNTRUSTED_ROOT`, use `git -c http.sslBackend=openssl ...` or set `git config --local http.sslBackend openssl`.

### Frontend (`apps/web`)
```bash
cd apps/web
bun install       # or: npm install
bun run dev       # Vite dev server at http://localhost:3000
bun run lint      # Type-check via tsc --noEmit
bun run build     # Production build to dist/
```

## Key Architecture Decisions

1. **ULID Identifiers:** All TeamBoard tables (`users`, `departments`, `employee_profiles`, `document_categories`, `announcements`, `documents`) and Sanctum `personal_access_tokens` use ULIDs (`HasUlids`, `foreignUlid`, `ulidMorphs`).
2. **RBAC & Ownership:**
   - Roles (`App\Enums\UserRole`): `admin`, `employee`, `viewer`.
   - Gates (`AppServiceProvider`): `employee:manage`, `employee:view`, `announcement:create`, `announcement:delete_any`, `announcement:pin`, `document:upload`, `document:delete_any`.
   - Policies (`AnnouncementPolicy`, `DocumentPolicy`): Authors/uploaders may edit/delete their own announcements and delete their own documents; Admins may manage any; only Admins may pin announcements.
   - Inactive users (`is_active = false`) are rejected (`403`) on login.
3. **Document Storage Model:** `POST /api/v1/documents` accepts validated metadata JSON (`file_name`, `file_url`, `mime_type`, `file_size`, `category_id`) assuming external/client binary storage.
4. **Testing Hygiene:** In PHPUnit feature tests, `Tests\TestCase::authHeaders()` calls `$this->app['auth']->forgetGuards()` so switching Bearer tokens between requests in a single test never reuses a cached Sanctum user.

## Agent Checklist Before Finishing Any Task

- Do not commit secrets to `.env.example` or tracked files.
- Keep `apps/api/` and `apps/web/` cleanly separated.
- Run `php artisan test` after any `apps/api/` change.
- Run `bun run lint` / `npm run lint` after any `apps/web/` change.

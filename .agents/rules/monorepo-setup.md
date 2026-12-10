# TeamBoard Monorepo Rules

## Workspace Layout
- `apps/api/` — Laravel 13 REST API (PHP 8.4+, Sanctum, PostgreSQL, ULIDs).
- `apps/web/` — React 19 + Vite + TypeScript + Tailwind CSS v4 frontend.
- `docs/` — Shared specifications (e.g., `docs/rbac.md`).
- Never place app source files at the repository root; keep backend changes under `apps/api/` and frontend changes under `apps/web/`.

## Backend (`apps/api`) Rules
- **ULIDs Everywhere:** All domain tables and Eloquent models use ULIDs (`HasUlids`, `$table->ulid('id')->primary()`, `foreignUlid()`, `ulidMorphs('tokenable')`). Validate foreign key inputs with the `ulid` rule, never `integer`.
- **RBAC & Ownership:**
  - Roles live in `App\Enums\UserRole` (`ADMIN`, `EMPLOYEE`, `VIEWER`).
  - Enforce coarse permissions via Gates in `AppServiceProvider` and route middleware (`can:...`).
  - Enforce resource ownership via Policies (`AnnouncementPolicy`, `DocumentPolicy`) — authors/uploaders can edit/delete their own records, Admins can manage any, only Admins can pin announcements, and Viewers are read-only (and blocked from `/employees`).
  - Never allow `is_pinned` to be mass-assigned during announcement creation (`POST /api/v1/announcements`); pinning is strictly via `PATCH /api/v1/announcements/{announcement}/pin`.
- **Active Accounts:** Always enforce `$user->is_active` on authentication flows.
- **Documents:** `POST /api/v1/documents` is metadata-only JSON (`title`, `file_name`, `file_url`, `mime_type`, `file_size`, `category_id`); validate `file_url` as `url`.
- **Config & Secrets:** Never commit real secrets (`APP_KEY`, API keys, invite secrets) to `.env.example`. Wire all custom env vars in `config/*.php` rather than calling `env()` in app code.
- **Verification:** Always run `php artisan test` from `apps/api/` after backend changes. Use PHP 8.4+ with `pdo_pgsql` enabled for PostgreSQL commands.

## Frontend (`apps/web`) Rules
- Keep Vite config (`copy-unbundled-src-assets` and `DISABLE_HMR` handling) intact.
- Use TypeScript strict typing and run `tsc --noEmit` (`npm run lint` / `bun run lint`) and `build` to verify changes.
- Target the Laravel API base URL `/api/v1` when wiring backend endpoints.
- Document binary uploads go directly from browser to **Vercel Blob** (`@vercel/blob/client` via `api/blob/upload.ts`), returning the HTTPS `fileUrl` to store in `apps/api` (`POST /api/v1/documents`).

# TeamBoard Web-to-API Integration Plan

## Goal Description

Integrate every module in `apps/web` (React 19 + Vite 8 + TanStack Query + Zustand) with the live Laravel 13 REST API in `apps/api` (`/api/v1`), step by step from **Authentication** through **Document Upload (Vercel Blob + PostgreSQL)**.

**Execution Rule:** Every phase ends with a **Deliverables & Verification Gate** checklist. Each deliverable, automated check, and manual test must be checked off (`[x]`) before proceeding to the next phase.

```mermaid
flowchart LR
    P0["Phase 0: API Client & Proxy"] --> P1["Phase 1: Auth & Profile"]
    P1 --> P2["Phase 2: Departments"]
    P2 --> P3["Phase 3: Employee Directory"]
    P3 --> P4["Phase 4: Announcements"]
    P4 --> P5["Phase 5: Feedback, Search & Overview"]
    P5 --> P6["Phase 6: Documents & Vercel Blob"]
```

---

## Phase 0 — API Client Foundation & Local Dev Proxy

### Changes
- **[MODIFY] [vite.config.ts](file:///c:/Users/Dev%20Lee/Documents/@DevLee/apps/TeamBoard/apps/web/vite.config.ts)**: Proxy `/api/v1` -> `http://127.0.0.1:8000` (`changeOrigin: true`).
- **[NEW] [client.ts](file:///c:/Users/Dev%20Lee/Documents/@DevLee/apps/TeamBoard/apps/web/lib/api/client.ts)**: Shared `apiRequest<T>` wrapper (Bearer token injection, `401` auto-logout, Laravel validation error parsing, `buildQueryString`).
- **[NEW] [mappers.ts](file:///c:/Users/Dev%20Lee/Documents/@DevLee/apps/TeamBoard/apps/web/lib/api/mappers.ts)**: Bidirectional `snake_case` <-> `camelCase`, `Role` casing, and Laravel pagination mappers.

### Phase 0 Deliverables & Verification Gate
- [x] `apps/web/vite.config.ts` proxies `/api/v1` to `http://127.0.0.1:8000`
- [x] `apps/web/lib/api/client.ts` created with Bearer auth, `401` handling, and `ApiClientError`
- [x] `apps/web/lib/api/mappers.ts` created for all domain entities and pagination
- [x] Automated check: `cd apps/web && npm run lint` passes with 0 errors
- [x] Manual check: Vite proxy forwards `GET http://localhost:3000/api/v1/...` to `127.0.0.1:8000` without CORS errors

---

## Phase 1 — Authentication, Session & Self-Profile

### Changes
- **Backend (`apps/api`)**:
  - **[MODIFY] `UserResource.php`**: Include `created_at`, `updated_at`, and `'profile' => new EmployeeResource($this->whenLoaded('profile'))`.
  - **[MODIFY] `AuthController.php`**: Eager-load `profile.department` on `login`, `adminLogin`, `register`, and `me`; add `updateProfile()` (`PATCH /api/v1/auth/me`).
  - **[MODIFY] `routes/api.php`**: Register `PATCH /api/v1/auth/me` under `auth:sanctum`.
  - **[MODIFY] `AuthApiTest.php`**: Add tests for `profile.department` on `/auth/me` and `PATCH /auth/me`.
- **Frontend (`apps/web`)**:
  - **[MODIFY] `lib/api/auth.api.ts`**: Wire `login`, `me`, `logout`, `forgot-password`, `reset-password`, and `updateProfile` to `/api/v1/auth/*`.
  - **[MODIFY] `src/stores/useSessionStore.ts`**: Hydrate `currentUser` from `/auth/me` and clean up mock defaults.

### Phase 1 Deliverables & Verification Gate
- [x] `POST /api/v1/auth/login` and `GET /api/v1/auth/me` return `user` with `profile.department`
- [x] `PATCH /api/v1/auth/me` updates and persists the logged-in user's profile
- [x] `apps/web/lib/api/auth.api.ts` has zero `mockDb` auth references
- [x] Automated check: `cd apps/api && php artisan test` passes (30/30); `cd apps/web && npm run lint` passes (0 errors)
- [x] Manual check: Login (`admin@teamboard.test` / `password`), reload persistence, edit profile in `/settings` & reload, logout, and verify invalid/inactive login error message

---

## Phase 2 — Departments

### Changes
- **Backend (`apps/api`)**:
  - **[MODIFY] `DepartmentController.php`**: Add `withCount(['employees', 'announcements'])` and `per_page` support on `index()`.
  - **[MODIFY] `DepartmentResource.php`**: Expose `employee_count` and `announcement_count`.
- **Frontend (`apps/web`)**:
  - **[MODIFY] `lib/api/departments.api.ts`**: Wire `useDepartmentsQuery` (`GET /api/v1/departments`) and `useCreateDepartmentMutation` (`POST /api/v1/departments`).

### Phase 2 Deliverables & Verification Gate
- [x] `GET /api/v1/departments` returns `employee_count` and `announcement_count`
- [x] `apps/web/lib/api/departments.api.ts` uses live API with zero `mockDb` references
- [x] Automated check: `cd apps/api && php artisan test` passes (31/31); `cd apps/web && npm run lint` passes (0 errors)
- [x] Manual check: `/departments` shows 4 seeded PostgreSQL departments with real counts; Admin creates a department and it persists on refresh; non-Admin cannot create (`403`)

---

## Phase 3 — Employee Directory

### Changes
- **Backend (`apps/api`)**:
  - **[MODIFY] `EmployeeController.php`**: Add `search`, `department_id`, `role`, `is_active`, and `per_page` filters on `index()`; support atomic User+Profile creation in `store()` (keeping `user_id` backwards compatibility); support `role`/`is_active` updates in `update()`.
  - **[MODIFY] `EmployeeStoreRequest.php` & `EmployeeUpdateRequest.php`**: Validate combined creation and `role`/`is_active` updates.
  - **[MODIFY] `EmployeeApiTest.php`**: Add tests for combined creation, filters, and `is_active`/`role` updates.
- **Frontend (`apps/web`)**:
  - **[MODIFY] `lib/api/employees.api.ts`**: Wire `useInfiniteEmployeesQuery`, `useCreateEmployeeMutation`, `useUpdateEmployeeMutation`, and `useToggleEmployeeActiveMutation`.

### Phase 3 Deliverables & Verification Gate
- [x] `GET /api/v1/employees` supports search, department, role, active status, and pagination
- [x] `POST /api/v1/employees` creates User + EmployeeProfile atomically; `PUT /api/v1/employees/{id}` updates profile + `role`/`is_active`
- [x] `apps/web/lib/api/employees.api.ts` uses live API with zero `mockDb` references
- [x] Automated check: `cd apps/api && php artisan test` passes (33/33); `cd apps/web && npm run lint` passes (0 errors)
- [x] Manual check: `/directory` lists seeded employees with working filters/pagination; Admin adds a new employee who can log in; Admin deactivates employee and deactivated user receives `403` on login; Viewer is restricted

---

## Phase 4 — Announcements & Pinning

### Changes
- **Backend (`apps/api`)**:
  - **[MODIFY] `AnnouncementController.php`**: Eager-load `author.profile`; add `search`, `department_id` (incl. `company-wide`), `pinned_only`, and `per_page` filters on `index()`.
  - **[MODIFY] `AnnouncementApiTest.php`**: Add filter and `author.profile` test assertions.
- **Frontend (`apps/web`)**:
  - **[MODIFY] `lib/api/announcements.api.ts`**: Wire list, create (+ admin `PATCH /pin` chain when `isPinned`), toggle pin, and delete.

### Phase 4 Deliverables & Verification Gate
- [x] `GET /api/v1/announcements` returns `author.profile` and supports search/department/company-wide/pinned filters
- [x] `apps/web/lib/api/announcements.api.ts` uses live API with zero `mockDb` references
- [x] Automated check: `cd apps/api && php artisan test` passes (34/34); `cd apps/web && npm run lint` passes (0 errors)
- [x] Manual check: `/announcements` shows pinned items first with real author names; filters work; Employee creates & deletes own announcement; Admin pins/unpins and deletes any announcement

---

## Phase 5 — Feedback, Global Search & Overview Dashboard

### Changes
- **Backend (`apps/api`)**:
  - **[NEW] Migration, Model, Controller, Request, Resource, Factory, Test** for `feedback` (`GET/POST /api/v1/feedback`, ULID primary key).
  - **[MODIFY] `DashboardController.php`**: Add `total_storage_bytes` and `total_feedback` to `GET /api/v1/dashboard/stats`.
- **Frontend (`apps/web`)**:
  - **[MODIFY] `lib/api/feedback.api.ts`**: Wire `GET/POST /api/v1/feedback`.
  - **[MODIFY] `lib/api/search.api.ts`**: Query live endpoints in parallel for `SearchSheet`.
  - **[MODIFY] `lib/api/overview/*.ts`**: Wire KPI counts, Headcount donut, Recent Notices, Activity, Calendar, and Digest to live API data.

### Phase 5 Deliverables & Verification Gate
- [x] `feedback` migration runs cleanly on PostgreSQL and `GET/POST /api/v1/feedback` is tested
- [x] `GET /api/v1/dashboard/stats` includes `total_storage_bytes` and `total_feedback`
- [x] `feedback.api.ts`, `search.api.ts`, and `overview/*.ts` use live API with zero `mockDb` references
- [x] Automated check: `cd apps/api && php artisan test` passes (36/36); `cd apps/web && npm run lint` passes (0 errors)
- [x] Manual check: Overview KPIs/charts match PostgreSQL; `Cmd/Ctrl+K` Global Search returns live results; `/feedback` submission persists on refresh

---

## Phase 6 — Document Categories, Documents & Vercel Blob Upload

### Changes
- **Backend (`apps/api`)**:
  - **[MODIFY] `DocumentCategoryController.php` & `DocumentCategoryResource.php`**: Add `withCount('documents')` -> `document_count`.
  - **[MODIFY] `DocumentController.php`**: Eager-load `uploadedBy.profile`; add `search`, `category_id`, `mime_type`, and `per_page` filters on `index()`.
- **Vercel Services Blob Service**:
  - **[NEW] Dedicated Node service for `/api/blob/*`** (e.g. `apps/blob/`) wired in root [vercel.json](file:///c:/Users/Dev%20Lee/Documents/@DevLee/apps/TeamBoard/vercel.json) (`/api/blob/(.*)` -> `service: "blob"`) so `POST /api/blob/upload` and `DELETE /api/blob/delete` work live on Vercel Services.
- **Frontend (`apps/web`)**:
  - **[MODIFY] `lib/api/documents.api.ts`**: Wire categories (`GET/POST /api/v1/document-categories`), documents (`GET/POST/DELETE /api/v1/documents`), and Vercel Blob upload/delete.
  - **[DELETE] `lib/api/mockDb.ts`**: Remove completely once all imports are gone.
- **Cloud Provisioning & Deployment**:
  - Provision Neon Postgres (`vercel install neon`) and Vercel Blob (`vercel storage create teamboard-docs --type blob`), configure `APP_KEY`, migrate Neon, and deploy to Vercel.

### Phase 6 Deliverables & Verification Gate
- [x] `GET /api/v1/document-categories` returns `document_count`; `GET /api/v1/documents` supports filters and returns `uploaded_by.profile`
- [x] `apps/web/lib/api/documents.api.ts` uses live API + Vercel Blob (all `lib/api/*.api.ts` modules now live)
- [x] Dedicated `apps/blob` service wired in `vercel.json` for `/api/blob/*`
- [ ] Neon Postgres + Vercel Blob provisioned, migrated, and deployed on Vercel
- [x] Automated check: `cd apps/api && php artisan test` passes (37/37); `cd apps/web && npm run lint && npm run build` passes
- [x] Manual check: Upload real PDF/image in `/documents` -> progress completes -> stored in Vercel Blob -> metadata persisted in PostgreSQL -> file opens/downloads -> delete removes both DB record and Blob object (verified locally; final cloud check after Neon + prod deploy)

# TeamBoard

TeamBoard is an internal team hub monorepo for managing the employee directory, departments, company announcements, and shared documents with Role-Based Access Control (RBAC).

## Repository Structure

```text
TeamBoard/
├── apps/
│   ├── api/          # Laravel 13 REST API (PHP 8.4+, Sanctum, PostgreSQL, ULIDs)
│   ├── blob/         # Hono service for Vercel Blob client uploads & deletion
│   ├── mobile/       # Planned Expo + React Native iOS & Android application
│   └── web/          # React 19 + Vite + TypeScript + Tailwind CSS v4 Web UI
├── docs/             # Setup, database, events, and RBAC specifications
├── .agents/          # Agent rules and planning artifacts
├── vercel.json       # Vercel Services production config (web + blob + api)
├── AGENTS.md         # Coding agent instructions and repo conventions
└── README.md
```

## Quick Start

### 1. Backend API (`apps/api`)

Requires PHP `>= 8.4` with `pdo_pgsql` and `pgsql` extensions enabled, Composer, and PostgreSQL.

```bash
cd apps/api
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate:fresh --seed
php artisan serve --host=127.0.0.1 --port=8000
```

- Health check: `GET http://127.0.0.1:8000/up`
- API base URL: `http://127.0.0.1:8000/api/v1`
- Full API docs: [apps/api/README.md](apps/api/README.md)

### 2. Web UI (`apps/web`)

Requires Node.js or Bun.

```bash
cd apps/web
bun install # or: npm install
bun run dev # or: npm run dev
```

- Local dev server: `http://localhost:3000`
- Full Web docs: [apps/web/README.md](apps/web/README.md)

### 3. Mobile application (`apps/mobile`, future)

Native iOS and Android support is planned with Expo and React Native. The mobile
application will consume the existing `/api/v1` endpoints and share its
authentication, RBAC, and data contracts with the web client.

- Planning and integration guide: [apps/mobile/README.md](apps/mobile/README.md)

## Roles & Seeded Demo Accounts

All seeded accounts use the password `password`:

| Role | Email | Username | Access Summary |
| :--- | :--- | :--- | :--- |
| `admin` | `admin@teamboard.test` | `admin` | Full employee, department, category, announcement, pin, and document management |
| `employee` | `employee@teamboard.test` | `jdoe` | View directory, create & manage own announcements/documents |
| `employee` | `designer@teamboard.test` | `slea` | View directory, create & manage own announcements/documents |
| `viewer` | `viewer@teamboard.test` | `viewer` | Read-only access to announcements, documents, departments, categories, and dashboard stats |

## Verification

- **API tests**: `cd apps/api && php artisan test`
- **Web typecheck**: `cd apps/web && bun run lint` (or `npm run lint`)
- **Web production build**: `cd apps/web && bun run build` (or `npm run build`)

## Author & Repository

- **Author:** Ankain Lesly ([@ankain-lesly](https://github.com/ankain-lesly))
- **Repository:** [https://github.com/ankain-lesly/teamboard-g9](https://github.com/ankain-lesly/teamboard-g9)
- **Live App:** [https://teamboard.leslychuo.me](https://teamboard.leslychuo.me)

### Participants --

| Name | Matriculation Number |
| :--- | :--- |
| Ankain Lesly Chuo | `UBa25PP236` |
| Chung Collins Ngveme | `UBa25PP223` |
| Anye Wencelaus Tamasang | `UBa25PP234` |
| Vuyof Bless Shwenyingong | `UBa25PP159` |
| Cho Blaise Walla | `UBa25PP224` |

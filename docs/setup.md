# Local Setup

## Prerequisites

### Backend

- PHP 8.4 or newer
- `pdo_pgsql` and `pgsql` extensions
- Composer
- PostgreSQL

### Web

- Node.js or Bun
- npm or Bun package manager

### Optional Mobile Development

- Node.js
- Expo CLI through `npx expo`
- Expo Go or platform-specific iOS and Android tooling

## Backend

```bash
cd apps/api
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate:fresh --seed
php artisan serve --host=127.0.0.1 --port=8000
```

Configure `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD`
in `apps/api/.env`.

## Web

```bash
cd apps/web
cp .env.example .env
bun install # or npm install
bun run dev # or npm run dev
```

The web development server uses port `3000`.

## Mobile

The native mobile application is planned and is not currently implemented.
Development will begin under `apps/mobile` using Expo and React Native.
Planned setup details are documented in
[apps/mobile/README.md](../apps/mobile/README.md).

## Verification

```bash
cd apps/api && php artisan test
cd apps/web && npm run lint
cd apps/web && npm run build
```

# TeamBoard Web (`apps/web`)

Frontend web application for TeamBoard built with **React 19**, **Vite 8**, **TypeScript**, **Tailwind CSS v4**, **React Router v7**, **TanStack Query**, **Zustand**, and **shadcn / Base UI**.

## Tech Stack

- **Framework:** React 19 + TypeScript + Vite 8
- **Styling & UI:** Tailwind CSS v4 (`@tailwindcss/vite`), Base UI (`@base-ui/react`), shadcn, Lucide Icons, Motion
- **Routing & State:** `react-router-dom` v7, `zustand`, `@tanstack/react-query`
- **Storage & Uploads:** Vercel Blob (`@vercel/blob` client uploads via `/api/blob/upload` & cleanup via `/api/blob/delete`)

## Project Structure

```text
apps/web/
├── public/           # Static public assets & favicons
├── src/
│   ├── components/   # Reusable UI components (shadcn / Base UI)
│   ├── hooks/        # Custom React hooks
│   ├── lib/          # API clients, mappers, auth & blob utilities
│   ├── pages/        # Route pages
│   └── main.tsx      # Application entry
├── index.html
├── vite.config.ts
└── package.json
```

## Local Development Setup

```bash
cd apps/web
cp .env.example .env
bun install   # or: npm install
bun run dev   # or: npm run dev
```

The dev server runs on `http://localhost:3000`.

## Available Scripts

- `bun run dev` / `npm run dev` — Start Vite dev server on port `3000`
- `bun run build` / `npm run build` — Build production bundle to `dist/`
- `bun run preview` / `npm run preview` — Preview production build locally
- `bun run lint` / `npm run lint` — Type-check with `tsc --noEmit`
- `bun run clean` / `npm run clean` — Remove build artifacts

## Authentication and Role Preview

The web client persists the selected preview role in its session store. Preview
switching is available only to real admins and employees, and the server remains
the source of truth for every write operation. The API exposes
`can_switch_roles` and `switchable_roles` from `GET /api/v1/auth/me`.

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

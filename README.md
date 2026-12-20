# Fresher Welcome RPG

A browser-based campus exploration RPG built for university Freshers Welcome events. Players explore a pixel-art campus, hunt for hidden items, race for globally limited artifacts, fight bosses, and climb a live leaderboard — no traditional account required. An admin panel lets event staff configure events, items, spawns, bosses, prizes, and watch activity in real time.

The project is an npm-workspaces monorepo containing:

- **`apps/api`** — Express 5 + Prisma 7 + PostgreSQL REST/SSE backend
- **`apps/web`** — React 19 + Phaser 4 + Vite + Tailwind CSS 4 player game and admin panel
- **`packages/contracts`** — shared Zod schemas, DTO types, error codes, and SSE frame contracts

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Repository layout](#repository-layout)
- [Prerequisites](#prerequisites)
- [Quick start with Docker Compose](#quick-start-with-docker-compose)
- [Local development](#local-development)
- [Environment variables](#environment-variables)
- [Database](#database)
- [Available scripts](#available-scripts)
- [API overview](#api-overview)
- [Gameplay flows](#gameplay-flows)
- [Admin panel](#admin-panel)
- [Deployment notes](#deployment-notes)
- [Testing and quality checks](#testing-and-quality-checks)
- [Troubleshooting](#troubleshooting)
- [Security notes](#security-notes)
- [Known limitations](#known-limitations)
- [Credits and license](#credits-and-license)

---

## Features

### Player experience

- Join an active event as a guest with a display name and optional student/admission ID
- Resume a session after refresh using a stored recovery token
- Explore a Tiled-authored 2D campus map rendered with Phaser 4
- Discover hidden normal items for points; each pickup is recorded once per participant
- Compete in a first-come-first-served global artifact race with live SSE announcements
- Build an inventory that is consumed when entering a boss encounter
- Fight bosses locally in Phaser while the server remains authoritative for eligibility, rewards, and scoring
- Retry lost boss attempts, quit an encounter, or win a one-time boss reward plus an in-scene attempt score
- View a live leaderboard of participants with active sessions
- Works on desktop and touch devices

### Admin experience

- Cookie-based admin login (HttpOnly JWT)
- Event lifecycle management (`DRAFT` → `ACTIVE` → `ENDED` → `ARCHIVED`) and final leaderboard snapshots
- CRUD for item definitions (normal items and artifacts)
- CRUD for map spawns with a coordinate picker and Tiled map preview
- CRUD for bosses, prizes, and prize awards
- Participants, active sessions, score transactions, artifact claims, and boss encounter audit views
- Live event stream (SSE) on the overview/event detail views
- Force-end active sessions

---

## Tech stack

| Area | Technology |
|---|---|
| Monorepo | npm workspaces |
| Runtime | Node.js `>=22.12.0` (`.nvmrc` pins Node 24) |
| API | Express 5, TypeScript, Zod 4, `jose`, `helmet`, structured JSON logging |
| Database | PostgreSQL 17, Prisma ORM 7 (`prisma-client` generator + `@prisma/adapter-pg`) |
| Web | React 19, Vite 8, Phaser 4, Tailwind CSS 4 |
| Web state/routing | TanStack Query, TanStack Router, Zustand |
| Shared contracts | `@fresher/contracts` — Zod schemas/types built as CJS + ESM |
| Containers | Docker multi-stage builds + Docker Compose (Postgres, migrate job, API, nginx web) |
| Quality | TypeScript strict mode, ESLint |

---

## Architecture

```text
Browser
├── Player app  (/)          React 19 + Phaser 4, lazy-loaded game bundle
└── Admin app   (/admin)     React 19 + TanStack Router/Query
        │
        │  apiFetch + Zod validation against @fresher/contracts
        ▼
Express 5 API  (apps/api)
├── /api/*                    player plane
├── /api/admin/*              admin plane (HttpOnly cookie JWT)
├── /health, /health/live, /health/ready
└── /openapi.json, /docs      development/test only (Scalar UI)
        │
        │  Prisma 7 + @prisma/adapter-pg
        ▼
PostgreSQL 17
```

Key design points:

- **Shared contracts first.** Zod schemas, DTO types, error codes, and SSE frame types live in `packages/contracts`. The API validates requests with them, and the web client validates every response envelope with them.
- **Functional N-tier API.** Repositories, services, and controllers are factory functions (`create<Feature><Layer>(deps)`). Services return typed `Result<T, E>` values; expected business errors are not thrown. `createErrorHandler` maps every error variant exhaustively to HTTP status codes.
- **Server-authoritative game state.** Item pickups, artifact claims, inventory consumption, boss rewards, and scoring happen inside database transactions. The client only simulates movement/combat and renders the result.
- **In-memory event buses.** Player world events and admin live events are broadcast through in-memory buses and Server-Sent Events. This is intentionally single-instance; running multiple API replicas requires a shared pub/sub layer.
- **Same-origin production web.** The nginx image in Docker proxies `/api` and `/health` to the API container, keeping the admin cookie first-party and removing CORS from the browser path.

---

## Repository layout

```text
fresher-welcome-rpg/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/
│   │   │   └── seed/index.ts
│   │   ├── src/
│   │   │   ├── app.ts                  # Express app factory (HTTP plumbing + route composition)
│   │   │   ├── server.ts               # DB connect, HTTP listen, cleanup timer, graceful shutdown
│   │   │   ├── config/                 # env validation, game constants
│   │   │   ├── db/                     # Prisma client (used only by server/seed)
│   │   │   ├── docs/                   # runtime OpenAPI document
│   │   │   ├── generated/prisma/       # Prisma generated client (gitignored)
│   │   │   ├── routes/                 # player.routes.ts, admin.routes.ts
│   │   │   ├── shared/                 # errors, validation, logger, rate limit, SSE, shutdown
│   │   │   └── modules/
│   │   │       ├── player/             # sessions, progression, artifacts, boss, leaderboard, spawns, world-events
│   │   │       └── admin/              # auth, live, events, prizes, item definitions/spawns, bosses, audits
│   │   ├── Dockerfile
│   │   ├── prisma.config.ts
│   │   └── requests.http               # manual API request collection
│   └── web/
│       ├── public/assets/              # Tiled map, tilesets, objects, sprites, item icons
│       ├── src/
│       │   ├── app/                    # entry + providers
│       │   ├── features/player/        # join/loading screens, world bootstrap, hooks
│       │   ├── features/admin/         # admin pages, forms, API hooks, router
│       │   ├── game/                   # Phaser scenes, entities, bridge, UI overlays
│       │   ├── shared/                 # API client, env validation, UI primitives, helpers
│       │   └── styles/                 # Tailwind entry + boss-fight styles
│       ├── Dockerfile
│       ├── nginx.conf
│       └── vite.config.ts
├── packages/contracts/
│   ├── src/                            # shared Zod schemas, DTOs, errors, SSE types
│   └── scripts/                        # ESM package metadata helper
├── scripts/dev.mjs                     # runs API + web dev servers together
├── compose.yaml
├── .env.example                        # root template for Docker Compose
├── LICENSE
└── package.json
```

---

## Prerequisites

- **Node.js** `>=22.12.0` (Node 24 recommended; see `.nvmrc`)
- **npm** (bundled with Node)
- **PostgreSQL 17** (local install or the Compose `db` service)
- **Docker + Docker Compose v2** (optional, for the containerized stack)
- **Tiled** (optional, for editing `apps/web/public/assets/maps/Beginning Fields.json`)

---

## Quick start with Docker Compose

The root `.env` is used for Compose variable substitution. The API and web containers receive their own values from `compose.yaml`.

```bash
# 1. Create the Compose environment file
cp .env.example .env

# 2. Edit .env and set real values for at least:
#    POSTGRES_PASSWORD, ADMIN_EMAIL, ADMIN_PASSWORD, COOKIE_SECRET,
#    VITE_EVENT_ID, VITE_BOSS_GATE_X, VITE_BOSS_GATE_Y

# 3. Build and start db, migrate, api, and web
docker compose up --build -d

# 4. Seed the demo event, items, spawns, and bosses (one-time, idempotent)
docker compose run --rm migrate npm run db:seed -w @fresher/api
```

Open:

- Player game: <http://localhost:8080/>
- Admin panel: <http://localhost:8080/admin> (log in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`)

Useful commands:

```bash
docker compose ps
docker compose logs -f api
docker compose down          # stop containers, keep database volume
docker compose down -v       # stop and delete the database volume
```

How it works:

- `db` starts PostgreSQL 17 with a `pgdata` volume and a `pg_isready` healthcheck.
- `migrate` is a one-shot job that runs `prisma migrate deploy`; `api` waits for it to complete.
- `api` runs as a non-root `node` user, listens on port 4000 internally, and is healthchecked at `/health/ready`.
- `web` serves the Vite build through nginx on `${WEB_PORT:-8080}` and proxies `/api` and `/health` to `api:4000`.
- The web bundle is built with `VITE_API_URL` empty, so the browser uses same-origin requests through nginx.
- `VITE_EVENT_ID`, `VITE_BOSS_GATE_X`, and `VITE_BOSS_GATE_Y` are **build-time** values; rebuild the `web` image after changing them.

---

## Local development

### 1. Install dependencies

```bash
npm install
```

This installs all workspaces and runs `prisma generate` in `apps/api` via its `postinstall` script.

### 2. Create environment files

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
cp .env.example .env   # only needed for Docker Compose
```

Edit `apps/api/.env` with your PostgreSQL connection strings and admin credentials. Edit `apps/web/.env` if your API is not on `http://localhost:4000` or you want a different event/gate position.

### 3. Start PostgreSQL and prepare the database

If you do not have PostgreSQL running locally:

```bash
docker compose up -d db
```

Make sure `DATABASE_URL` and `DIRECT_URL` in `apps/api/.env` point to a reachable database (for the Compose `db` service, the host is `localhost` and the port is `5432`).

```bash
# Apply migrations in development (creates a migration if the schema changed)
cd apps/api
npx prisma migrate dev

# Seed the demo event (idempotent)
cd ../..
npm run db:seed -w @fresher/api
```

For deploying already-committed migrations without prompting:

```bash
npm run db:migrate:deploy -w @fresher/api
```

### 4. Run the dev servers

```bash
npm run dev
```

This builds `@fresher/contracts` and starts both workspaces via `scripts/dev.mjs`:

- Web (Vite): <http://localhost:5173>
- API (Express): <http://localhost:4000>
- API docs (development only): <http://localhost:4000/docs>

You can also start them separately:

```bash
npm run dev:api
npm run dev:web
```

### 5. Log in as admin

The admin panel lives at <http://localhost:5173/admin>. Use the `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `apps/api/.env` (the example file uses `admin@example.com` / `change-me` for local development only).

The seeded event ID is `11111111-1111-4111-8111-111111111111`, and the example web env points at it. The seeded boss gate is at map coordinates `(534, 472)`.

---

## Environment variables

Never commit `.env` files. Only `.env.example` templates are tracked.

### Root `.env` (Docker Compose)

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `POSTGRES_USER` | no | `fresher` | Database user in the `db` container |
| `POSTGRES_PASSWORD` | **yes** | — | Database password in the `db` container |
| `POSTGRES_DB` | no | `fresher_rpg` | Database name |
| `ADMIN_EMAIL` | **yes** | — | Admin login email |
| `ADMIN_PASSWORD` | **yes** | — | Admin login password |
| `COOKIE_SECRET` | **yes** | — | HS256 secret for the admin JWT cookie |
| `VITE_EVENT_ID` | **yes** | — | Event UUID the player client joins (baked at build time) |
| `VITE_BOSS_GATE_X` | **yes** | — | Boss gate X coordinate on the initial map |
| `VITE_BOSS_GATE_Y` | **yes** | — | Boss gate Y coordinate on the initial map |
| `PUBLIC_ORIGIN` | no | `http://localhost:8080` | Browser origin used by the API CORS allowlist |
| `WEB_PORT` | no | `8080` | Host port published by the web container |
| `DATABASE_URL` / `DIRECT_URL` | no | — | Present in `.env.example` for reference; Compose overrides them to use the `db` host |
| `VITE_API_URL` | no | — | Present in `.env.example` for reference; the Compose web build leaves it empty for same-origin requests |

### `apps/api/.env`

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `NODE_ENV` | no | `development` | `development`, `test`, or `production` |
| `PORT` | no | `4000` | API listen port |
| `TRUST_PROXY` | no | `0` | Number of trusted reverse-proxy hops (`1` behind nginx) |
| `LOG_LEVEL` | no | `info` | `debug`, `info`, `warn`, or `error` |
| `CORS_ORIGIN` | no | `http://localhost:5173` | Comma-separated exact browser origins; `*` is rejected |
| `DATABASE_URL` | **yes** | — | PostgreSQL connection string for runtime queries |
| `DIRECT_URL` | **yes** | — | Direct PostgreSQL connection string used by Prisma migrations |
| `ADMIN_EMAIL` | **yes** | — | Admin login email |
| `ADMIN_PASSWORD` | **yes** | — | Admin login password |
| `COOKIE_SECRET` | **yes** | — | Secret used to sign the admin JWT cookie |
| `RATE_LIMIT_SESSION_WINDOW_MS` | no | `60000` | Session join/resume rate-limit window |
| `RATE_LIMIT_SESSION_MAX` | no | `60` | Requests per window for join/resume |
| `RATE_LIMIT_ADMIN_LOGIN_WINDOW_MS` | no | `900000` | Admin login rate-limit window |
| `RATE_LIMIT_ADMIN_LOGIN_MAX` | no | `10` | Login requests per window |
| `SHUTDOWN_TIMEOUT_MS` | no | `10000` | Graceful shutdown force-exit timeout |

Notes:

- Special characters in database passwords (for example `#`) must be percent-encoded in the URL.
- `DIRECT_URL` is used for migrations (useful with pooled providers such as Supabase/Neon); `DATABASE_URL` is used at runtime.
- `CORS_ORIGIN` must list exact origins, including scheme and port.

### `apps/web/.env`

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `VITE_API_URL` | no | empty | API base URL. Leave empty/omit to call the current origin (used by the Docker nginx image) |
| `VITE_EVENT_ID` | **yes** | — | Event UUID the player joins |
| `VITE_BOSS_GATE_X` | **yes** | — | Boss gate X coordinate on the initial map |
| `VITE_BOSS_GATE_Y` | **yes** | — | Boss gate Y coordinate on the initial map |

All `VITE_*` values are inlined by Vite at build time. Changing them requires restarting the dev server or rebuilding the production bundle.

---

## Database

Prisma schema: `apps/api/prisma/schema.prisma`. The runtime client uses the `prisma-client` generator with `@prisma/adapter-pg`; generated output lives in `apps/api/src/generated/prisma` and is gitignored.

Main model groups:

- **Event configuration** — `Event`, `ItemDefinition`, `ItemSpawn`, `Boss`, `EventPrize`
- **Participants and presence** — `EventParticipant`, `ParticipantCredential`, `GameSession`
- **Scoring and inventory** — `ScoreTransaction`, `ParticipantInventory`, `ParticipantItemCollection`, `ArtifactClaim`, `ParticipantBossReward`
- **Boss encounters** — `BossEncounter`, `BossAttempt`, `BossEncounterItem`
- **Final standings and awards** — `EventLeaderboardSnapshot`, `EventPrizeAward`

### Seed data

`npm run db:seed -w @fresher/api` runs `apps/api/prisma/seed/index.ts` (idempotent upserts with stable UUIDs):

- Event: **Freshers Welcome 2026 — Campus Quest** — ID `11111111-1111-4111-8111-111111111111`, status `ACTIVE`
- 6 item definitions:
  - `NORMAL`: Old Storage Key (50), Senior's Iced Coffee (75), Lost Orientation Map (100), Freshers Stamp (50)
  - `ARTIFACT`: Founder's Golden Crest (500), Ancient Campus Compass (250)
- 6 spawns on the `beginning-fields` map
- 2 bosses: Dean of Deadlines (minimum score 50, reward 500) and Dean of Finals (minimum score 200, reward 500)

The seed requires `DATABASE_URL`. Bosses and spawns are scoped to the seeded event. Use the admin panel to create additional events and configuration.

### Migrations and resets

```bash
# Development: apply migrations and create a new one if the schema changed
cd apps/api && npx prisma migrate dev

# Deploy committed migrations (used by Docker Compose)
npm run db:migrate:deploy -w @fresher/api

# Regenerate the Prisma client after schema changes
npm run prisma:generate -w @fresher/api

# Drop and recreate the local database, apply migrations, and run the seed
cd apps/api && npx prisma migrate reset
```

Do not edit already-applied migration SQL files; Prisma stores migration checksums and will report a modified migration. Create a new migration instead.

### Session cleanup and retention

- `apps/api/src/server.ts` runs an expired-session sweep every 60 seconds.
- The active leaderboard only includes participants whose session has not expired.
- The schema is designed so participant-owned ephemeral rows cascade from `event_participants`, while permanent event/snapshot/prize/award tables survive participant cleanup. A full participant purge job is not included yet.

---

## Available scripts

### Root (run from the repository root)

| Script | Description |
|---|---|
| `npm run dev` | Build contracts, then start API + web dev servers |
| `npm run dev:api` | Build contracts, then start only the API dev server |
| `npm run dev:web` | Build contracts, then start only the web dev server |
| `npm run build` | Build contracts and all workspaces |
| `npm run typecheck` | Build contracts, then typecheck all workspaces |
| `npm run lint` | Lint all workspaces |
| `npm test` | Run workspace test scripts |

### `@fresher/api` (`apps/api`)

| Script | Description |
|---|---|
| `postinstall` | Runs `prisma generate` after install |
| `prisma:generate` | Generate the Prisma client |
| `db:migrate:deploy` | Apply committed migrations |
| `db:seed` | Run the idempotent seed |
| `dev` | `tsx watch src/server.ts` |
| `build` | `prisma generate && tsc && tsc-alias` |
| `start` | Run the compiled server (`node dist/server.js`) |
| `lint` | ESLint |
| `typecheck` | `tsc --noEmit` |
| `test` | `tsx --test` |

### `@fresher/web` (`apps/web`)

| Script | Description |
|---|---|
| `dev` | Vite dev server |
| `build` | `tsc -b && vite build` |
| `preview` | Preview the production build |
| `lint` | ESLint |
| `typecheck` | `tsc -b` |

### `@fresher/contracts` (`packages/contracts`)

| Script | Description |
|---|---|
| `build` | Build CommonJS + ESM outputs and write the ESM package metadata |
| `typecheck` | Typecheck both builds without emitting |

---

## API overview

- **Base URL (local dev):** `http://localhost:4000`
- **Player routes:** `/api/*`
- **Admin routes:** `/api/admin/*`
- **Health:** `/health`, `/health/live`, `/health/ready`
- **Interactive API docs (development/test only):** `/docs` and `/openapi.json` — currently covers health and the player plane. The admin plane is modeled in `@fresher/contracts` and validated on both server and client.

### Envelopes and conventions

Success (`200` / `201`):

```json
{ "ok": true, "data": { } }
```

Error:

```json
{
  "ok": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": {}
  }
}
```

- **Validation failures:** always `400 VALIDATION_FAILED` with `details: [{ path, message }]`.
- **Unknown route:** `404 ROUTE_NOT_FOUND`.
- **Unexpected failure:** `500 INTERNAL_SERVER_ERROR`.
- **Request tracing:** every response has `X-Request-Id` (a valid incoming value is echoed, otherwise a UUID is generated).
- **Request body limit:** `100kb` JSON; oversized bodies return `413 PAYLOAD_TOO_LARGE`.
- **Hardening:** `helmet` security headers (CSP disabled outside production so `/docs` works), CORS allowlist with credentials, fixed-window rate limits.
- **Rate limits:** session join/resume share a per-IP limiter (default 60/min); admin login has a stricter limiter (default 10/15min). Limited routes return `429 RATE_LIMITED` with `Retry-After` and `RateLimit-*` headers.

### Health probes

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Full health check (database `SELECT 1`) |
| GET | `/health/live` | Liveness check; does not query the database |
| GET | `/health/ready` | Readiness check (database `SELECT 1`; `503` when unreachable) |

### Player plane

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/sessions` | Join an active event as a guest participant |
| POST | `/api/sessions/resume` | Restore a participant using participant ID + recovery token |
| POST | `/api/sessions/:sessionId/heartbeat` | Extend the session expiry |
| DELETE | `/api/sessions/:sessionId` | End the session |
| GET | `/api/progression/:sessionId` | Score, collected spawn IDs, and current inventory |
| POST | `/api/progression/collect` | Collect a normal item spawn once per participant |
| GET | `/api/spawns/event/:eventId` | List active spawns (optional `mapKey` filter) |
| GET | `/api/artifacts/event/:eventId` | List active artifact spawns and claim status |
| POST | `/api/artifacts/claim` | Atomically claim a global artifact |
| GET | `/api/boss-encounters/events/:eventId` | List the event's bosses |
| POST | `/api/boss-encounters/enter` | Check eligibility, consume inventory, and start/resume an encounter |
| POST | `/api/boss-encounters/:encounterId/retry` | Start the next attempt after a loss |
| POST | `/api/boss-encounters/:encounterId/quit` | Exit an encounter (score and session remain) |
| POST | `/api/boss-encounters/:encounterId/win` | Finish an encounter as a win and award the one-time reward + attempt score |
| GET | `/api/leaderboard/event/:eventId?limit=20` | Active-session leaderboard (`limit` 1–100) |
| GET | `/api/world-events/stream/:eventId` | SSE stream announcing artifact claims |

### Admin plane

All admin routes except login/logout require the admin cookie. List endpoints are paginated with `?page=1&pageSize=20` (`pageSize` max 100) and return `{ items, page, pageSize, total }`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/admin/auth/login` | Log in and set the HttpOnly admin cookie |
| POST | `/api/admin/auth/logout` | Clear the admin cookie |
| GET | `/api/admin/auth/me` | Current admin identity |
| GET | `/api/admin/events` | List events |
| GET | `/api/admin/events/:id` | Event detail |
| POST | `/api/admin/events` | Create an event |
| PATCH | `/api/admin/events/:id` | Update an event |
| PATCH | `/api/admin/events/:id/status` | Transition event status |
| POST | `/api/admin/events/:id/snapshot` | Capture the final leaderboard snapshot (event must be `ENDED`) |
| GET | `/api/admin/events/:eventId/live` | SSE live event stream |
| GET | `/api/admin/item-definitions` | List item definitions |
| GET | `/api/admin/item-definitions/:id` | Item definition detail |
| POST | `/api/admin/item-definitions` | Create an item definition |
| PATCH | `/api/admin/item-definitions/:id` | Update an item definition |
| DELETE | `/api/admin/item-definitions/:id` | Delete an item definition |
| GET | `/api/admin/item-spawns` | List item spawns |
| GET | `/api/admin/item-spawns/:id` | Item spawn detail |
| POST | `/api/admin/item-spawns` | Create an item spawn |
| PATCH | `/api/admin/item-spawns/:id` | Update an item spawn |
| PATCH | `/api/admin/item-spawns/:id/toggle` | Toggle spawn active state |
| DELETE | `/api/admin/item-spawns/:id` | Delete an item spawn |
| GET | `/api/admin/bosses` | List bosses |
| POST | `/api/admin/bosses` | Create a boss |
| PATCH | `/api/admin/bosses/:id` | Update a boss |
| DELETE | `/api/admin/bosses/:id` | Delete a boss |
| GET | `/api/admin/event-prizes` | List event prizes |
| POST | `/api/admin/event-prizes` | Create an event prize |
| PATCH | `/api/admin/event-prizes/:id` | Update an event prize |
| DELETE | `/api/admin/event-prizes/:id` | Delete an event prize |
| GET | `/api/admin/prize-awards` | List prize awards (requires `eventId`) |
| PATCH | `/api/admin/prize-awards/:id` | Verify, claim, or forfeit an award |
| GET | `/api/admin/participants` | List participants |
| GET | `/api/admin/sessions` | List sessions |
| DELETE | `/api/admin/sessions/:id` | Force-end a session |
| GET | `/api/admin/score-transactions` | Score ledger audit view |
| GET | `/api/admin/artifact-claims` | Artifact claim audit view |
| GET | `/api/admin/boss-encounters` | Boss encounter audit view |

### Real-time streams

- **Player stream** — `GET /api/world-events/stream/:eventId` sends a `CONNECTED` frame and `ARTIFACT_CLAIMED` events when a global artifact is claimed, plus periodic keep-alive comments.
- **Admin stream** — `GET /api/admin/events/:eventId/live` sends `CONNECTED` plus live frames for session starts/ends, artifact claims, score updates, and event status changes. Frames use `event: <TYPE>` and a JSON payload that includes the same `type` field; heartbeats keep the connection alive through proxies.
- Both buses are in-memory and single-instance. On `SIGINT`/`SIGTERM`, the server clears timers, closes all SSE connections, stops accepting HTTP traffic, disconnects Prisma, and force-exits after `SHUTDOWN_TIMEOUT_MS`.

### Admin authentication

- Login sets the `campus_rpg_admin` cookie: HttpOnly, HS256 JWT, subject `admin`, 12-hour TTL.
- Cookie flags: `SameSite=Strict; Secure` when `NODE_ENV=production`, `SameSite=Lax` otherwise.
- Missing/invalid auth returns `401 UNAUTHENTICATED`.
- In production, the `Secure` cookie requires HTTPS on any host other than `localhost`.

---

## Gameplay flows

### 1. Onboarding, recovery, and presence

1. The player submits a display name (and optional admission ID/character preset) on the join screen.
2. `POST /api/sessions` creates the participant, a hashed recovery credential, and a game session, returning a one-time recovery token.
3. The browser stores the participant ID and recovery token in `localStorage`; the session ID stays in memory.
4. On refresh, `POST /api/sessions/resume` validates the token, rotates the session, and restores the score.
5. The client sends heartbeats every `heartbeatIntervalMs` (20s). If heartbeats stop, the session expires, the participant drops off the active leaderboard, and a background sweep removes expired sessions.
6. A global session-expiry handler clears local game state and retries resume; a failed resume returns to the join screen.

### 2. Map load and normal items

1. The world bootstrap loads progression (`GET /api/progression/:sessionId`), spawns (`GET /api/spawns/event/:eventId?mapKey=...`), artifacts, and event bosses.
2. Phaser hides already-collected normal spawns and claimed artifacts.
3. Touching a normal spawn calls `POST /api/progression/collect`. The server inserts a unique collection row, increments inventory and score, and writes an idempotent score transaction in one transaction.
4. Consuming items later never deletes the collection row, so a spawn stays collected for that participant.

### 3. Global artifact race

1. Two players can touch the same artifact spawn at the same time.
2. Both call `POST /api/artifacts/claim`; the database unique constraint on `(eventId, itemSpawnId)` lets only one transaction win.
3. The loser receives `409 ARTIFACT_ALREADY_CLAIMED`.
4. The winner publishes `ARTIFACT_CLAIMED` to the world-event bus, the player SSE stream announces it, and Phaser removes the artifact for everyone.

### 4. Boss encounters

1. `POST /api/boss-encounters/enter` checks the boss's `minimumScore` and `minimumArtifactCount`, creates an `IN_PROGRESS` encounter + first attempt, snapshots and clears the player's inventory into the encounter, and resumes an existing in-progress encounter without consuming items twice.
2. Phaser runs the fight locally. On defeat, `POST .../retry` closes the previous attempt as `LOSS` and creates the next attempt at no inventory cost.
3. `POST .../quit` marks the encounter `QUIT` and returns the player to campus with score and session intact.
4. `POST .../win` marks the encounter `WON`, grants the one-time boss reward once per participant/boss, and awards a server-clamped attempt score using an idempotent `BOSS_ATTEMPT:<encounterId>` score transaction. The response returns the authoritative score total.

---

## Admin panel

Route prefix: `/admin` (lazy-loaded separately from the player game).

- `/admin/login` — email/password login
- `/admin` — overview with live activity feed and live status
- `/admin/events` — event list and lifecycle
- `/admin/events/$eventId` — event detail
- `/admin/item-definitions` — item catalog CRUD
- `/admin/item-spawns` — spawn list; `/admin/item-spawns/new` and `/admin/item-spawns/$spawnId/edit` show the map coordinate picker
- `/admin/bosses` — boss CRUD
- `/admin/event-prizes` — prize configuration
- `/admin/prize-awards` — winner verification/claim/forfeit workflow
- `/admin/participants` — participant list
- `/admin/sessions` — active sessions and force-end
- `/admin/audit` — score transactions, artifact claims, and boss encounter audit tabs

Admin mutations return the full updated entity (or `{ deleted: true }`) so the client can update its query cache without an extra refetch.

---

## Deployment notes

- Build the API image with the `runtime` target (default in Compose) and the web image as a static nginx site.
- The Compose stack is designed for a single API instance. The in-memory event buses and SSE connection registry do not coordinate across replicas; horizontal scaling requires a shared pub/sub layer (for example Redis) and a shared SSE broadcast mechanism.
- Put TLS in front of nginx for any non-localhost deployment. Production admin cookies are `Secure`.
- Set `CORS_ORIGIN` (or Compose `PUBLIC_ORIGIN`) to the exact public web origin. Wildcards are rejected at startup.
- `TRUST_PROXY` must match the number of reverse-proxy hops in front of the API (`1` for the provided nginx container) so rate limiting and request logs see the real client IP.
- Back up the PostgreSQL data volume (`pgdata` in Compose) and run migrations as a release step before starting the new API.
- Seeding is a manual one-shot command and is idempotent.
- `NODE_ENV=production` disables the `/openapi.json` and `/docs` routes and enables the stricter helmet CSP and `Secure` admin cookie.
- The Docker build context excludes `node_modules`, build output, `.env*`, generated Prisma output, and local tooling via `.dockerignore`.

---

## Testing and quality checks

```bash
npm run typecheck
npm run lint
npm run build
npm test
```

Current status:

- Typecheck and build pass for contracts, API, and web.
- Lint passes with two pre-existing React hook dependency warnings (no errors).
- `npm test` currently runs the API's `tsx --test` script with no test files yet; there is no CI workflow in this repository yet.

---

## Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| API exits at startup with invalid environment variables | Missing required values in `apps/api/.env` (`DATABASE_URL`, `DIRECT_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `COOKIE_SECRET`) or an invalid `CORS_ORIGIN` |
| `prisma generate` fails during `npm install` | The Prisma schema or config is invalid; `prisma generate` does not require a database, but `prisma migrate` and `db:seed` do |
| Prisma cannot connect to PostgreSQL | Check the service is running, host/port are correct, and special characters in the password are percent-encoded |
| Migration checksum / modified migration error | An already-applied file under `apps/api/prisma/migrations` was edited; create a new migration or reset the local database |
| Browser CORS error | `CORS_ORIGIN` must include the exact web origin (scheme + host + port), comma-separated; `*` is rejected |
| Admin login appears to succeed but `/me` is unauthorized | In production the cookie is `Secure`; use HTTPS (or `localhost`) so the browser stores it |
| Web build fails with missing `VITE_EVENT_ID` / boss gate coordinates | Set `VITE_EVENT_ID`, `VITE_BOSS_GATE_X`, and `VITE_BOSS_GATE_Y`; `VITE_*` values are read at startup/build time |
| Changed `.env` values have no effect in Docker | `VITE_*` values are baked at build time; rebuild with `docker compose build --no-cache web` or rebuild the image |
| SSE connection drops or buffers | Use the provided nginx config (disables proxy buffering for SSE) and remember the buses are single-instance |
| Docker build fails on Prisma OpenSSL warning | The API Dockerfile installs OpenSSL in its base stage; rebuild the image |
| Port already in use | Change `PORT` (API), Vite's port, or `WEB_PORT` (Compose web host port) |

---

## Security notes

- Change every example secret before exposing the app: database password, `ADMIN_PASSWORD`, and `COOKIE_SECRET`.
- Never commit `.env` files or generated Prisma output.
- The Compose stack does not publish the PostgreSQL port; keep the database private in production.
- Admin login is rate-limited and uses an HttpOnly, signed JWT cookie. Use HTTPS so the `Secure` cookie is sent only over TLS.
- Request logs are structured JSON and redact sensitive context keys; do not add secrets to log messages.
- The player API trusts the server for scoring, eligibility, and reward idempotency — do not move those checks into the client.
- If you discover a security issue, please report it privately rather than opening a public issue.

---

## Known limitations

- Automated tests and CI are not set up yet.
- SSE/world events use in-memory buses and are single-instance only.
- The development OpenAPI/Scalar docs cover health and the player plane; the admin plane is documented by the shared contracts and route handlers.
- A full participant retention/purge job is not implemented yet (only expired game-session cleanup runs).
- All `VITE_*` configuration is build-time rather than runtime.
- Game art asset licenses/sources should be reviewed before redistribution (see below).

---

## Credits and license

### License

The source code in this repository is released under the **MIT License** — see [`LICENSE`](./LICENSE).

### Assets and attribution

The MIT license applies to the source code only. Game art and other media under `apps/web/public/assets/` remain the property of their respective creators and are **not** relicensed by MIT unless explicitly stated.

- Tileset/object/map art: project notes credit **_The Fan-tasy Tileset_ by Ventilatore**. Please verify the pack's current license and attribution terms before redistributing.
- Other sprites, boss art, item icons, and backgrounds: sources were not recorded in the repository's original notes. If you are a creator of an asset used here and want a correction or removal, please open an issue.

### Built with

React, Phaser, Vite, Tailwind CSS, TanStack Query/Router, Zustand, Express, Prisma, PostgreSQL, Zod, and other open-source packages listed in the workspace `package.json` files.

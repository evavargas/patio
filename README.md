# Patio

An educational 3D game for children aged 6 to 11 (Uruguay, with a view to Latin America) and a web panel for moderators and administrators.

The goal is for the child to understand and solve certain problems better, **not** to maximize screen time.

## Status

A usable first version is built and deployed: API, game and panel work end to end. It has not been opened to players yet. Real-device performance, store packaging and the pre-launch checklist are still pending (see below).

| Piece | Where | Production |
| --- | --- | --- |
| Game (web) | `apps/game` | https://patio-game.pages.dev |
| Panel (web) | `apps/panel` | https://patio-panel.pages.dev |
| API (NestJS) | `apps/api` | https://patio-api-941885042651.us-central1.run.app |

Hosting: Cloudflare Pages (game and panel), Google Cloud Run (API), MongoDB Atlas M0 (database).

## What is built

**Product principles (enforced in code and review):** no analytics, ads or third-party SDKs; no CDN, fonts are self-hosted; WCAG 2.2 AA; player text is always plain text; no streaks, player rankings, urgency, notifications, penalties, shown solutions or attempt counting; the player level is computed on the server and never sent to the game.

**Contracts** (`packages/contracts`): JSON Schema is the single source of truth. Types and validators are generated; `/v1` changes are additive only.

**API** (`apps/api`):
- Game endpoints: register a player, recover with a code, `GET /v1/me`, `GET /v1/day`, `POST /v1/results`, banned words.
- Panel endpoints under `/v1/panel`: auth with rotating refresh tokens, groups, players, challenges, day sets, rules, limits, banned words, accounts and invitations, stats, rankings, and confirmed deletions with impact preview.
- Scope service so a moderator never sees another moderator's groups; a permission matrix test covers every route by role.
- Single clock function, ESLint-enforced module boundaries, a dev-only seed.

**Game** (`apps/game`):
- Stitch-style schoolyard (React Three Fiber, Rapier) and the Blender alien (`documentation/alien.py`) as the player, with Idle, Walk and Jump animations.
- Registration with a one-time recovery code, recovery by code, the daily set, three mechanics (drag and drop, number input, word drop), and a result queue with retries.
- Profile screen (mode, language), drag-to-orbit camera with keyboard alternative (Q/E, R/F), joystick and jump button for touch.
- es-UY and English, theme tokens only, accessible DOM screens.

**Panel** (`apps/panel`): nine views (Summary, Players, Groups with drag board, Rankings, Challenges with an editor for the three mechanics, Days, Rules, Banned words, Accounts), shadcn/Radix components, es-UY and English, strict CSP.

**Theme** (`packages/theme`): "Patio Uruguayo Sunset" theme, light and dark, with a WCAG contrast check in CI.

**Delivery:** GitHub Actions CI (lint, typecheck, tests with MongoDB, build, API image build), a daily encrypted backup workflow, an API `Dockerfile`, and a deployment runbook (`docs/runbook-despliegue.md`, in Spanish).

## Run it locally

Requires Node 24.18, pnpm 12.10 and Docker.

```
pnpm install
pnpm db:up          # local MongoDB 8.0.38 in Docker
pnpm db:seed        # dummy data in patio_dev (development only)
pnpm dev:api        # API on 127.0.0.1:8080
pnpm dev:game       # game
pnpm dev:panel      # panel on :5173, proxies /v1 to the API
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

Development accounts for the seed are documented in `apps/api/README.md`. They only work in development; the seed refuses to run in production.

## What is pending

**Before opening to players**
- Measure performance on a real Android device (candidate: Xiaomi Redmi Note 9 Pro) with `?perf=1`. Everything so far is a headless count (about 84 draw calls, 26k triangles), not frame rates. Known risks: 3.5 MB bundle (1.2 MB gzipped), ~13 MB asphalt texture, 2048 shadow map, alien drawn twice in the shadow pass. Fallbacks: `alien-low.glb`, smaller shadow and texture.
- Real banned-word list, real rules (points, levels), terms and privacy text (the terms text is a placeholder).
- Restore drill for the backup, plus a first successful backup run; `mongodump` against Atlas M0 and the gpg step have never run.
- Load test (Atlas M0 allows 100 operations per second).
- Verify `TRUST_PROXY_HOPS` on Cloud Run (the `1` is provisional; a wrong value breaks per-IP rate limits).
- Gmail SMTP: the first real invitation email has not been sent.
- Google Cloud budget and alerts (a budget only warns, it does not cap spending; `--max-instances 5` is the real cap).
- An initial-settings command for a fresh database (only `create-admin` exists); verify the API with an empty `settings` collection.

**Mobile**
- Test the web game on a real phone; add safe-area insets (notch, gesture bar), decide orientation, check the HUD in portrait and with the on-screen keyboard.
- Capacitor app (Android first): not added; Android SDK not installed. Allowed plugins: Preferences, App, StatusBar, optionally Screen Orientation; only the `INTERNET` permission. Confirm the Capacitor origin against CORS, system dark mode in the WebView, and Google Play Families and App Store review rules.
- The panel has not been reviewed on small screens.

**Product and quality**
- Accessibility: no automated audit (axe) has run; TalkBack and screen reader checks on device are pending.
- Game: no real asset catalog (challenge images show the `assetId` as text), no Tailwind in the game (plain CSS with tokens), a challenge whose answer can never be satisfied is not flagged, opening a toy does not require being near it, the recovery code cannot be shown again.
- Panel: days are ordered with buttons instead of drag, no challenge preview, no list of pending invitations (API gap), no virtualization on long board columns, no heat map, bundle splitting.
- Limits stored with `PUT /limits` are not yet read by the registration, recovery and login limiters.
- Group capacity is not strict under concurrent registrations (concurrency tests were dropped on purpose).
- Cloudflare Pages is delegated to Workers by `wrangler`; projects were created with `--force`. Deploys are manual from a developer machine until the repo is connected to Cloudflare. If Pages is retired, migrate to Workers with assets.
- When upgrading Radix, recompute the two `style-src` hashes in `apps/panel/public/_headers`.
- Open decisions and questions are tracked in `docs/memory/open-questions.md`.

## How the project is organized

All product and architecture context lives in [`docs/context`](docs/context) (in Spanish): vision, architecture, backend, database, game, panel, contracts, theme and accessibility, security and privacy, testing, infrastructure. Decisions and open questions are in [`docs/memory`](docs/memory). Visual references are in [`docs/design`](docs/design).

Monorepo (pnpm workspaces): `apps/api`, `apps/game`, `apps/panel`, `packages/contracts`, `packages/theme`, `tools`.

## How it is built with AI

The project is set up to work with AI agents (Claude Code). [CLAUDE.md](CLAUDE.md) is the context index, and decisions are written down so any agent or person can resume the work without losing judgment.

# Resume Autopilot

Upload a résumé once. Maintain a structured career record, sync evidence-backed GitHub activity, and update the original PDF by changing only the text that needs to change. When the original PDF cannot be used for an overlay, the app can fall back to a one-page PDF built from its stored template profile; that fallback may not match every original font or detail exactly.

Resume Autopilot is not a template mill. It keeps one structured, approval-gated career record as the source of truth, and renders an export from that record — never from extracted raw text and never from the last PDF. Accuracy and explicit user approval beat automation theater.

Product and engineering specs live in [`docs/`](./docs).

---

## Table of contents

- [What it does](#what-it-does)
- [Product rules](#product-rules)
- [Features](#features)
- [Tech stack](#tech-stack)
- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Production deployment](#production-deployment)
- [Environment variables](#environment-variables)
- [Database](#database)
- [npm scripts](#npm-scripts)
- [Routes](#routes)
- [Data model](#data-model)
- [GitHub integration](#github-integration)
- [AI extraction (optional)](#ai-extraction-optional)
- [Testing](#testing)
- [Design system](#design-system)
- [Known limitations](#known-limitations)
- [Troubleshooting](#troubleshooting)
- [Documentation](#documentation)

---

## What it does

- Parses an uploaded **PDF or DOCX** resume into a structured profile + career entities.
- Stores every extracted field as something **you review and confirm** before it enters the record.
- Tracks career entities (education, experience, projects, skills, achievements, certifications, courses, leadership, contributions) with source, verification status, and an include-on-resume toggle.
- Syncs **real, evidence-backed GitHub activity** — merged pull requests, contribution counts, repository counts — and only ever surfaces metrics that are actually distinct (a contribution count is not a merged-PR count).
- Routes narrative resume changes through an **approval inbox**; numeric GitHub stats update immediately, and the organization `Open source` line is derived automatically at generation time (GitHub never proposes a bullet per PR).
- Ranks and fits content to a **strictly one-page** PDF using the stored template profile (geometry, typography, section order, colors, columns).
- Scores the export with **internal, measurable ATS checks** and reports how to improve each one.

## Product rules

These are invariants, not suggestions. Do not regress them.

- Never invent metrics, skills, or jobs.
- Never silently overwrite fixed profile fields — only `updateProfileAction` or a confirmed extraction.
- Never silently swap in a generic resume template.
- Contribution count ≠ merged PR count ≠ commit count ≠ repository count.
- Export fails closed if the result is not exactly one page.
- Preview iframes stream the stored PDF from `/api/resume/file/:id`.

## Features

| Area | What you get |
| --- | --- |
| Onboarding | Drag-and-drop PDF/DOCX upload, extraction preview, per-field review, confirm-to-record |
| Career record | Fixed profile fields + entity list with source/verification badges, include/exclude toggle, delete, manual add |
| Achievement inbox | Review resume-relevant GitHub skill suggestions; accept / save for later / reject |
| GitHub | OAuth connect (or labeled dev-mode mock), sync runs, merged PRs grouped by organization, distinct stats |
| Editor | Template profile summary, choose which approved entities appear on the page |
| Preview | Side-by-side original upload vs. current generated PDF |
| ATS | Internal score + per-check outcome (pass / partial / fail) and a concrete "how to improve" |
| History | Every version preserved and never overwritten, with diffs vs. the previous snapshot |
| Settings | Replace original resume, open the career record, edit fixed profile, delete all data |

## Tech stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript `strict`
- **Styling:** Tailwind CSS v4 (`@import "tailwindcss"` + `@theme inline`), dark-first glass design system
- **Data:** PostgreSQL + Prisma ORM and private file storage (Supabase)
- **Auth:** Auth.js v5 (`next-auth` beta) with the Prisma adapter — GitHub OAuth + a dev-mode Credentials provider
- **PDF:** `pdf-lib` for generation (Times core-font mapping with a `PDF_ENGINE_FALLBACK` limitation code), `unpdf` for PDF text extraction
- **Documents:** `mammoth` (DOCX), `jszip`
- **Validation:** Zod at upload / AI / template boundaries
- **UI:** `lucide-react` icons, Radix primitives, `class-variance-authority`, `tailwind-merge`
- **Tests:** Vitest

## How it works

```
 Upload (PDF/DOCX)
        │
        ▼
 Parse → ParseResult (profile + DraftEntity[])
        │
        ▼
 User confirms  ──────────────►  CareerProfile + CareerEntity[]   (source of truth)
        ▲                                   │
        │                                   ▼
 InboxItem (narrative)          Rank + one-page fit plan
        │                                   │
        └──── approve / defer ──────────────┤
                                            ▼
                              pdf-lib render → validate page count
                                            │
                                            ▼
                        ResumeVersion (PDF + snapshot + ATS score)
                                            │
                                            ▼
                              /api/resume/file/:id (inline PDF)
```

1. **Ingest** — the uploaded file is stored privately per user; a `TemplateProfile` JSON is derived (geometry, typography, sections, columns) and kept as a reference to the original layout.
2. **Confirm** — extracted entities are shown for review; only on confirmation do they become `CareerEntity` rows.
3. **Compose** — `rankEntities` orders by relevance to `targetRole`, and `planOnePageFit` decides what to keep vs. hold back.
4. **Render** — the app overlays approved text changes onto the uploaded PDF to keep its existing page layout intact. If the original cannot be overlaid, `renderResumePdf` builds a page from the stored template profile. `validatePdf` blocks export unless the result is exactly one page.
5. **Score** — `analyzeResume` runs internal ATS checks over the rendered text.
6. **Persist** — a `ResumeVersion` stores the PDF path, an immutable snapshot, and the score. Previous versions are never overwritten.

## Project structure

```
src/
  app/
    actions/           # Server actions ("use server") — the only mutation surface
    api/               # Route handlers: auth, health, resume upload + file streaming
    app/               # Authenticated area: dashboard, career, github, inbox, editor,
                       # preview, ats, history, jobs, settings
    login/             # Sign-in (GitHub OAuth + dev mode)
    layout.tsx         # Root layout (fonts, viewport, theme)
    globals.css        # Design tokens + utilities
  components/
    forms/             # Client components wired to server actions
    ui/                # Primitives: button, card, badge, input, empty-state
    app-shell.tsx      # Sidebar + header shell
    nav-links.tsx      # Active-state navigation
  lib/
    ai/                # Optional OpenAI-compatible extraction (Zod-validated) + heuristic fallback
    ats/               # Internal ATS scoring
    career/            # Profile-field guards
    engine/            # Ranking + one-page fit planning + version generation
    files/             # Upload validation / kind detection
    github/            # Client, mock, sync, types
    parse/             # PDF/DOCX text extraction → ParseResult
    render/            # pdf-lib rendering + validation
    template/          # Template profile schema + defaults
    crypto.ts          # AES-256-GCM for GitHub tokens
    db.ts              # Prisma client singleton
    session.ts         # requireUser()
    storage.ts         # Local development + private Supabase Storage with user path guards
  auth.config.ts       # Edge-safe Auth.js config shared with middleware
prisma/schema.prisma   # Database schema
supabase/migrations/   # Init SQL for the Supabase SQL editor
docs/                  # PRD, TRD, MEMORY, APP_FLOW, DESIGN, RESUME_ENGINE, GITHUB_INTEGRATION, TESTING, IMPLEMENTATION_PLAN, TRACKER
```

## Getting started

### Prerequisites

- Node.js 20+
- A free **Supabase** project (used as the PostgreSQL database)

### 1. Install

```bash
npm install
```

`postinstall` runs `prisma generate` automatically.

### 2. Configure the environment

```bash
cp .env.example .env
```

At minimum, set `AUTH_SECRET`, `DATABASE_URL`, and `DIRECT_URL`.

### 3. Set up the database

Open your Supabase project → **SQL Editor → New query**, paste the contents of [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql), and click **Run**. This creates every table, enum, index and foreign key the app uses. The script is idempotent, so it is safe to run more than once.

Then configure `DATABASE_URL` with Supabase's **Transaction pooler** URI and `DIRECT_URL` with its **Session pooler** or direct connection URI. Replace the password and placeholders in `.env`.

Alternatively, with `DATABASE_URL` set you can skip the SQL editor and run `npx prisma db push` instead.

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

With `AUTH_DEV_MODE=true` (the example default) you can sign in without GitHub OAuth. GitHub sync then uses **simulated** data and shows a development-mode banner — that is not a live GitHub integration.

## Production deployment

See [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) for the Vercel + Supabase setup, private résumé storage, GitHub OAuth callback, required environment variables, and migration of any existing local files.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Supabase Postgres Transaction pooler connection string (`:6543`) for serverless runtime |
| `DIRECT_URL` | Yes for Prisma schema changes | Supabase Session pooler or direct connection for Prisma schema tooling |
| `SUPABASE_URL` | Yes in production | Supabase project URL for private file storage |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes in production | Server-only service role key for private file storage; never expose to the browser |
| `SUPABASE_STORAGE_BUCKET` | No | Private storage bucket name (default `resume-files`) |
| `AUTH_SECRET` | Yes | Auth.js session signing secret |
| `AUTH_URL` | Yes | App base URL (e.g. `http://localhost:3000`) |
| `AUTH_GITHUB_ID` | No | GitHub OAuth app client id — provider is only registered when set |
| `AUTH_GITHUB_SECRET` | No | GitHub OAuth app client secret |
| `TOKEN_ENCRYPTION_KEY` | Yes in production | AES-256-GCM key (32 bytes, base64) for GitHub tokens; development fallback only outside production |
| `AUTH_DEV_MODE` | No | `true` enables password-free dev sign-in and simulated GitHub outside production; production ignores it |
| `GROQ_API_KEY` | No | Groq API key ([console.groq.com/keys](https://console.groq.com/keys)); enables AI extraction, otherwise heuristics are used |
| `GROQ_MODEL` | No | Groq model id (default `openai/gpt-oss-120b`) |
| `GROQ_BASE_URL` | No | Groq API base URL (default `https://api.groq.com/openai/v1`) |
> Secrets are never logged, and resume text and tokens are never written to logs.

## Database

- **Target:** PostgreSQL via Prisma. Use Supabase's **Transaction pooler** for `DATABASE_URL` in serverless runtime and **Session pooler/direct** for `DIRECT_URL` when changing the Prisma schema.
- **Schema:** [`prisma/schema.prisma`](./prisma/schema.prisma)
- **Init SQL:** [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql) — generated with `prisma migrate diff`, for the Supabase SQL editor.

Every query is scoped by `userId` taken from the session.

## npm scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the dev server (clears the `.next` cache first) |
| `npm run build` | `prisma generate` then `next build` |
| `npm start` | Start the production server |
| `npm run lint` | ESLint |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Vitest in watch mode |
| `npm run clean` | Delete the `.next` build cache |
| `npm run db:generate` | `prisma generate` |
| `npm run db:push` | `prisma db push` |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run storage:migrate:dry-run` | Count local resume files that can migrate to Supabase Storage |
| `npm run storage:migrate` | Upload local resume files and update their database paths |

## Routes

### Pages

| Route | Description |
| --- | --- |
| `/` | Landing page |
| `/login` | Sign in (GitHub OAuth + dev mode) |
| `/app` | Dashboard — score ring, stats, quick actions, ATS link, upload-first empty state |
| `/app/career` | Career record: fixed profile + entities (linked from Settings) |
| `/app/inbox` | Achievement approval inbox |
| `/app/github` | GitHub connection, sync history, merged PRs |
| `/app/editor` | Choose what is included |
| `/app/preview` | Original vs. generated PDF |
| `/app/ats` | ATS score + checks (linked from the Dashboard card) |
| `/app/history` | Version history |
| `/app/settings` | Replace original, open career record, edit profile, delete data |

### API

| Route | Method | Description |
| --- | --- | --- |
| `/api/auth/[...nextauth]` | — | Auth.js handlers |
| `/api/health` | `GET` | Liveness probe — `{ ok: true, service: "resume-autopilot" }` |
| `/api/resume/upload` | `POST` | Authenticated resume upload |
| `/api/resume/file/[id]` | `GET` | Streams a stored PDF (version or original) inline, `Cache-Control: private, no-store` |

## Data model

Key Prisma models (see the full [schema](./prisma/schema.prisma)):

- `User`, `Account`, `Session`, `VerificationToken` — Auth.js adapter tables
- `CareerProfile` — fixed profile fields (one per user)
- `CareerEntity` — the source-of-truth record (type, source, verification, approval, `includeInResume`)
- `TemplateProfile` — the stored template JSON + limitations
- `ResumeDocument` — an uploaded original file
- `ResumeVersion` — a generated PDF, its immutable snapshot, and ATS score
- `InboxItem` — narrative changes awaiting approval
- `GithubConnection`, `GithubSyncRun`, `GithubContributionStat`, `MergedPullRequest`
- `JobTarget` — a pasted job description and its tailored versions

Enums: `EntityType`, `SourceKind`, `VerificationStatus`, `ApprovalStatus`, `VersionKind`, `SyncStatus`.

## GitHub integration

- **OAuth path:** create a GitHub OAuth app, set `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET`, and use `http://localhost:3000/api/auth/callback/github` locally or `https://YOUR-DOMAIN/api/auth/callback/github` in production. The provider is only registered when both are present.
- **Dev mode:** with `AUTH_DEV_MODE=true` and no OAuth account, GitHub data is simulated ([`src/lib/github/mock.ts`](./src/lib/github/mock.ts)) and clearly labeled in the UI. There is no personal access token field.
- Tokens are encrypted at rest with AES-256-GCM ([`src/lib/crypto.ts`](./src/lib/crypto.ts)).
- Merged PRs are de-duplicated by URL; GitHub search caps (~1000) set `truncated: true` on the sync run.
- Distinct metrics are kept distinct — contribution count, merged-PR count, commit count, and repository count are separate values.

## AI extraction (optional)

AI-assisted extraction runs on **Groq** via [`src/lib/ai/groq.ts`](./src/lib/ai/groq.ts), a thin client over Groq's OpenAI-compatible Chat Completions API. Set `GROQ_API_KEY` (and optionally `GROQ_MODEL` / `GROQ_BASE_URL`) to enable it. Output is validated with Zod; when no key is configured, the regex/heuristic fallback is always available, so AI is never required for the app to function.

## Testing

```bash
npm test
```

Unit tests live next to the libraries as `*.test.ts` and run with Vitest (parsing, ranking, rendering, ATS scoring, file validation, career guards, AI provider, GitHub types).

## Design system

Dark-first glass design system with an emerald accent, Inter + JetBrains Mono, and restrained motion.

- Tokens and utilities: [`src/app/globals.css`](./src/app/globals.css)
- Rationale and usage: [`docs/DESIGN.md`](./docs/DESIGN.md)
- A light theme is available via the `.light` class.
- `prefers-reduced-motion` is respected.

## Known limitations

- Scanned, image-only PDFs cannot yield a faithful text template (`SCANNED_IMAGE`).
- Exact original font embedding is incomplete; Times-Roman substitutes and the `PDF_ENGINE_FALLBACK` limitation code is always attached so the UI never pretends Chromium print is in use.
- GitHub search caps (~1000) mark sync runs as `truncated`.
- Playwright Chromium print is specified in the TRD but not installed in this MVP; `pdf-lib` is the active engine.

## Troubleshooting

**`TypeError: __webpack_modules__[moduleId] is not a function`**

This is a stale `.next` build-cache mismatch (commonly caused by running a production `next build` and then `next dev` on top of it). `npm run dev` no longer wipes `.next` — keeping the cache is what makes repeat route compiles fast. If the error appears, clear it explicitly:

```bash
npm run clean
npm run dev
```

Then hard-refresh the browser tab (Ctrl+Shift+R) to drop the old cached client chunks.

**Database connection errors**

Confirm `DATABASE_URL` is the Supabase **Transaction pooler** connection string (`:6543`) and `DIRECT_URL` is the **Session pooler** or direct connection string. Use the exact pooler username and host Supabase provides, then run `npx prisma db push`.

**`Timed out fetching a new connection from the connection pool` / database connection limit errors**

Serverless functions can create many short-lived database clients. Keep the Prisma pool small in `DATABASE_URL` (the example uses `connection_limit=1`) and use Supabase's Transaction pooler for app requests. For Prisma schema changes use `DIRECT_URL`, not the runtime pooler. Fixes:

- Keep `connection_limit` low on `DATABASE_URL`.
- Make sure only **one** `next dev` is running. `npm run dev` runs `predev → freeport`, which kills whatever is listening on `:3000` and then runs `next dev -p 3000`, so the server always owns port 3000 instead of silently falling back to `:3001`.

**`prisma` client type errors after a schema change**

```bash
npm run db:generate
```

## Documentation

| File | Contents |
| --- | --- |
| [`docs/PRD.md`](./docs/PRD.md) | Product requirements |
| [`docs/TRD.md`](./docs/TRD.md) | Technical requirements |
| [`docs/MEMORY.md`](./docs/MEMORY.md) | Architecture decisions, conventions, product rules, known limitations |
| [`docs/APP_FLOW.md`](./docs/APP_FLOW.md) | User and app flows |
| [`docs/DESIGN.md`](./docs/DESIGN.md) | Design system |
| [`docs/RESUME_ENGINE.md`](./docs/RESUME_ENGINE.md) | Ranking, one-page fit, rendering |
| [`docs/GITHUB_INTEGRATION.md`](./docs/GITHUB_INTEGRATION.md) | GitHub sync design |
| [`docs/TESTING.md`](./docs/TESTING.md) | Testing strategy |
| [`docs/IMPLEMENTATION_PLAN.md`](./docs/IMPLEMENTATION_PLAN.md) | Phased build plan |
| [`docs/TRACKER.md`](./docs/TRACKER.md) | Milestone status and verification log |

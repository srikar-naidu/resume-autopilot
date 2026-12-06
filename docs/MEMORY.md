# Project memory — Resume Autopilot

Update this file when architecture or conventions change.

## Purpose

Resume Autopilot maintains a structured career record and generates a one-page resume that preserves the user's original template. Accuracy and user approval beat automation theater.

## Current state (2026-12-05)

- Documentation set complete in `docs/` (10 files).
- Next.js App Router application implemented under `src/`.
- Prisma targets **Supabase Postgres** (`DATABASE_URL` pooled :6543 + `DIRECT_URL` direct :5432). `docker-compose.yml` is retained for a fully local Postgres. Init SQL was generated to `supabase/migrations/0001_init.sql` for the Supabase SQL editor. Connection values are placeholders until keys are supplied.
- PDF generation uses **pdf-lib** with a stored template profile (fonts mapped to Times core fonts). Limitation code `PDF_ENGINE_FALLBACK` is always attached so the UI does not pretend Chromium print is in use.
- GitHub: Auth.js OAuth when env is set; otherwise labeled **development mock** (`src/lib/github/mock.ts`).
- AI inbox extraction is optional; heuristics always available.
- Unit tests live next to libraries (`*.test.ts`) and run with Vitest.

## Architectural decisions

1. **Monolith Next.js** — App Router, server actions, thin route handlers.
2. **PostgreSQL + Prisma** — tenant data and Auth.js adapter tables.
3. **Career entities are source of truth** — not extracted raw text, not the last PDF.
4. **Template profile JSON** — geometry, typography, section order, colors, column model; original file retained as reference.
5. **pdf-lib layout** for generation — deterministic; not an AI-designed layout; not a stock colorful template.
6. **Approval inbox** for narrative resume changes; GitHub numeric stats update immediately; bullets go through inbox.
7. **Auth.js JWT sessions** so Credentials (dev mode) and GitHub OAuth both work. GitHub provider is only registered when client id/secret exist.
8. **AI optional** — Zod-validated structured output; heuristic fallback.
9. **Dev mode** — `AUTH_DEV_MODE=true` for local use without a GitHub OAuth app.
10. **Export fail-closed** on page count ≠ 1.
11. **Supabase Postgres** for hosted data — pooled URL (`?pgbouncer=true`) for the app, `directUrl` for migrations/pushes; the schema is also exportable as plain SQL for the Supabase SQL editor.

## Coding conventions

- TypeScript `strict`.
- `src/lib/*` for domain logic; `src/app/actions` for mutations.
- Zod at upload/AI/template boundaries.
- `userId` from session on every DB query.
- Do not log PII, resume text, or tokens.
- UI: dark-first glass design system, emerald accent, Inter + JetBrains Mono, restrained motion (tokens and utilities in `src/app/globals.css`, see DESIGN.md). A light theme is available via the `.light` class.
- Tests as `*.test.ts`. Do not mark tracker items complete unless verified.

## Important product rules (do not regress)

- Never invent metrics, skills, or jobs.
- Never silently overwrite fixed profile fields (only `updateProfileAction` / extraction confirm).
- Never silently swap in a generic resume template.
- Contribution count ≠ merged PR count ≠ commit count ≠ repo count.
- Job-tailored versions cannot add facts not in the approved record (JD keywords only match existing skills).
- Preview iframes stream the stored PDF from `/api/resume/file/:id`.

## Known limitations

- Scanned image-only PDFs cannot yield a faithful text template (`SCANNED_IMAGE`).
- Exact original font embedding is incomplete; Times-Roman substitutes with `PDF_ENGINE_FALLBACK`.
- GitHub search caps (~1000) set `truncated: true`.
- Live GitHub owner-type lookup can be chatty; consider caching owner types later.
- Playwright Chromium print is specified in TRD but not installed in this MVP; pdf-lib is the active engine.

## Environment

See `.env.example`. `.env` is gitignored.

## Session notes

- Implementation follows `docs/IMPLEMENTATION_PLAN.md`.
- Tracker: `docs/TRACKER.md`.

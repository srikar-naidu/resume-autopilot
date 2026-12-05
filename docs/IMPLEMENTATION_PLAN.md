# Implementation plan — Resume Autopilot

Build incrementally. Do not generate the entire product in one unstructured dump. After each milestone: tests for that slice, update `TRACKER.md`, update `MEMORY.md` if decisions changed.

## Dependency graph

```mermaid
flowchart LR
  M0[M0 Scaffold auth DB UI] --> M1[M1 Upload parse template]
  M0 --> M2[M2 Career record CRUD]
  M1 --> M2
  M2 --> M3[M3 GitHub OAuth sync]
  M2 --> M4[M4 Inbox NLP]
  M3 --> M5[M5 Content engine]
  M4 --> M5
  M1 --> M6[M6 Render one-page PDF]
  M5 --> M6
  M6 --> M7[M7 ATS + improve loop]
  M6 --> M8[M8 Versions diff]
  M5 --> M9[M9 Job tailoring]
  M6 --> M9
  M0 --> M10[M10 Settings security]
```

## Milestone 0 — Scaffold

- Next.js, Tailwind, shadcn primitives needed (button, input, dialog, tabs, dropdown, badge, separator, tooltip, sheet).
- Prisma schema + migrate.
- Auth.js GitHub + dev mode.
- App shell navigation (10 sections) with real routes.
- `.env.example`, Docker Compose Postgres.
- Health route.

**Done when:** signed-in user sees shell; DB connects; unauthenticated users cannot hit data APIs.

## Milestone 1 — Upload and parse

- Storage adapter.
- PDF and DOCX parsers → entities + template profile.
- Review UI + confirm.
- Heuristic parser always; AI enrichment if key present.

**Done when:** fixture resume produces structured entities the user can edit and save.

## Milestone 2 — Career record

- Entity CRUD, fixed-field guard.
- Include/exclude for resume.
- Evidence URLs.
- No demo hardcoded careers in production paths.

## Milestone 3 — GitHub

- OAuth token store encrypted.
- Sync job: stats, merged PRs, org grouping, languages, repos.
- Dedup by PR URL.
- Sync summary UI + history.
- Mock provider in dev mode (banner).

## Milestone 4 — Inbox

- Natural language → structured item (AI or heuristic).
- Accept/edit/reject/later.
- Manual type forms.
- Skill suggestions not auto-approved.

## Milestone 5 — Content engine

- Ranking, bullet generation (fact-only).
- Plan: add/replace/merge/exclude/ask.
- Target-role optional input.

## Milestone 6 — Render and one-page

- HTML from template profile.
- Playwright PDF.
- Fitting loop + user approval for drops.
- Validator page count === 1.
- Preview uses real PDF.

## Milestone 7 — ATS

- Deterministic checks and score explanation.
- Improve loop (no fabrication).

## Milestone 8 — History

- Immutable versions, diff visualization, re-download.

## Milestone 9 — Job tailoring

- JD parse, rank, separate version kind JOB.

## Milestone 10 — Security polish

- Delete account, file authz tests, rate limits, headers.

## Testing strategy (execution)

- Vitest for parsers, ranking, ATS, GitHub grouping, Zod AI validation.
- Playwright e2e: upload fixture → confirm → generate (may mock Chromium PDF in CI with pdf-lib fallback if browsers missing — document in TESTING.md).
- PDF validation unit tests with generated fixtures.

## Order of UI vs engine

Implement domain libraries first for each milestone, then wire UI. Do not ship dead buttons.

## Completion criteria for “working product”

Meets PRD acceptance 1–20 at a **reliable MVP** level:

- Real parse, real entities, real sync (or labeled mock), real PDF one-page path, real ATS explanations, real versions.
- Template preservation is profile-driven reconstruction with honesty about limits.
- Visual polish per DESIGN.md.

## If credentials missing

- `AUTH_DEV_MODE` + mock GitHub dataset in `src/lib/github/mock.ts`.
- UI: “Development mode — GitHub data is simulated.”
- README / `.env.example` setup for real OAuth and Postgres.

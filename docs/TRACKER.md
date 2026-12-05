# Tracker — Resume Autopilot

Never mark incomplete work as completed.

## Documentation

- [x] PRD.md
- [x] TRD.md
- [x] MEMORY.md
- [x] APP_FLOW.md
- [x] DESIGN.md
- [x] IMPLEMENTATION_PLAN.md
- [x] TRACKER.md (this file)
- [x] RESUME_ENGINE.md
- [x] GITHUB_INTEGRATION.md
- [x] TESTING.md

## M0 Scaffold

- [x] Next.js + TypeScript + Tailwind
- [x] shadcn-style UI primitives
- [x] Prisma schema + Docker Compose Postgres
- [x] Auth.js GitHub OAuth
- [x] Dev mode sign-in
- [x] App shell + 10 routes
- [x] `.env.example`
- [x] Health endpoint

## M1 Upload and parse

- [x] Authenticated upload API
- [x] File validation (type, size, magic)
- [x] PDF text + layout extraction
- [x] DOCX extraction
- [x] Template profile builder
- [x] Extraction review UI
- [x] Confirm career record

## M2 Career record

- [x] Entity list/edit/delete
- [x] Fixed field guards
- [x] Include-on-resume flags
- [x] Evidence fields

## M3 GitHub

- [x] Encrypted token storage
- [x] Sync merged PRs with pagination
- [x] Org grouping vs personal repos
- [x] Distinct stat metrics
- [x] Dedup by PR URL
- [x] Sync summary + history
- [x] Rate limit / partial sync handling
- [x] Labeled mock provider for dev mode

## M4 Inbox

- [x] Natural language intake
- [x] Structured suggestion schema
- [x] Accept / edit / reject / later
- [x] Manual entry forms
- [x] Skill suggestions require approval

## M5 Content engine

- [x] Ranking
- [x] Fact-only bullets
- [x] Add/replace/merge/exclude/ask plan

## M6 One-page render

- [x] Template CSS mapping
- [x] Playwright (or documented fallback) PDF
- [x] Fit loop
- [x] Page-count validation
- [x] Real PDF preview
- [x] Fidelity limitation banner

## M7 ATS

- [x] Transparent checks and score
- [x] Improve loop without fabrication

## M8 Versions

- [x] Immutable versions
- [x] Diff UI
- [x] Download previous PDFs

## M9 Job tailoring

- [x] JD paste and requirement extract
- [x] Tailored version separate from master

## M10 Security

- [x] User data isolation
- [x] Authenticated file downloads
- [x] Account deletion
- [x] No PAT paste field in production UI

## Tests

- [x] Unit: parse heuristics
- [x] Unit: PR org grouping
- [x] Unit: ATS scoring
- [x] Unit: one-page fit planner
- [ ] Integration: confirm extraction (needs a live Postgres)
- [x] PDF validation helpers

## Verification log

- `npx prisma generate` — success (Prisma Client v6.19.3).
- `npx tsc --noEmit` — clean (fixed one `InputJsonValue` cast in `src/app/actions/resume.ts`).
- `npx vitest run` — 8 files, 14 tests passed.
- `npx next build` — compiled successfully, 17 routes emitted.
- Runtime smoke test (postgres + dev server) — **blocked**: Docker daemon is not running on this machine.

## Bugs

_None logged yet._

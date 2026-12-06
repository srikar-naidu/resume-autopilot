# Technical Requirements Document — Resume Autopilot

## 1. Architecture

Monolithic **Next.js App Router** application:

- Browser: React UI, no secrets, no GitHub tokens.
- Server: Route handlers + server actions for auth, parsing, GitHub, AI, generation.
- Data: PostgreSQL via Prisma.
- Files: local encrypted-at-rest-capable storage adapter (`storage/`); object storage interface for production.
- Workers: in-process job runner for GitHub sync and PDF generation (queued via `SyncJob` / `GenerationJob` tables). Horizontal workers are a later split.

```
┌─────────────┐     ┌──────────────────────┐     ┌─────────────┐
│  Next.js UI │────▶│  Server actions/API  │────▶│  PostgreSQL │
└─────────────┘     │  Auth.js session     │     └─────────────┘
                    │  GitHub API client   │     ┌─────────────┐
                    │  AI provider         │────▶│ File store  │
                    │  Resume engine       │     └─────────────┘
                    └──────────────────────┘
```

All modules live under `src/`:

| Module | Responsibility |
| --- | --- |
| `src/lib/auth` | Auth.js, session, GitHub OAuth token encryption |
| `src/lib/db` | Prisma client |
| `src/lib/career` | Entity CRUD, approval, fixed-field guards |
| `src/lib/parse` | PDF/DOCX extraction → entities + template profile |
| `src/lib/template` | Template profile schema, CSS/PDF mapping |
| `src/lib/github` | API, pagination, org merged-PR aggregation, incremental sync |
| `src/lib/inbox` | NLP achievement parse, suggestion lifecycle |
| `src/lib/engine` | Ranking, bullets, one-page fitting |
| `src/lib/render` | HTML layout from template + pdf generation |
| `src/lib/ats` | Deterministic ATS checks + score |
| `src/lib/ai` | Provider abstraction, structured output, schema validate |
| `src/lib/storage` | User-scoped file I/O |
| `src/lib/pdf-validate` | Page count, extractability, overflow heuristics |

## 2. Technology stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Frontend | Next.js 15, React 19, TypeScript strict | App Router |
| Styling | Tailwind CSS 4, shadcn/ui (Radix) | Light default, dark via class |
| Backend | Next.js route handlers + server actions | Same origin |
| ORM | Prisma | PostgreSQL |
| Auth | Auth.js (next-auth v5) | GitHub provider |
| Validation | Zod | API, AI, entities |
| PDF parse | `unpdf` / pdf.js text+positions; `pdf-lib` | Layout hints |
| DOCX parse/write | `mammoth` extract; `docx` mutate when structure allows | Fallback: HTML reconstruction |
| PDF generate | Playwright Chromium print-to-PDF from template-styled HTML | Deterministic CSS, not AI layout |
| PDF validate | `pdf-lib` page count; pdf.js text items | Tests in `TESTING.md` |
| AI | Groq Chat Completions (`GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_BASE_URL`) | Optional; heuristic fallback |
| Tests | Vitest (unit), Playwright (e2e) | |

**Justified alternative:** If PostgreSQL is unavailable locally, `DATABASE_URL` may point at a Docker Compose Postgres. SQLite is **not** the production dialect.

## 3. Database design (Prisma models)

Core models (see `prisma/schema.prisma` for source of truth):

- `User` — Auth.js user
- `Account` / `Session` / `VerificationToken` — Auth.js
- `CareerProfile` — one per user; fixed contact/education snapshot + preferences
- `CareerEntity` — polymorphic typed entities (`EntityType` enum)
- `Evidence` — URL or stored file
- `TemplateProfile` — JSON geometry/typography/section map + original file id
- `GithubConnection` — encrypted refresh/access metadata, login, lastSyncAt, cursors
- `GithubSyncRun` — history, partial status, summaries, error codes
- `GithubContributionStat` — period-scoped counts (contrib vs merged PR vs commits vs repos)
- `MergedPullRequest` — canonical PR URL unique per user
- `InboxItem` — suggestions from AI/GitHub/manual
- `ResumeDocument` — original upload metadata
- `ResumeVersion` — immutable generation: PDF path, ATS score, snapshot JSON, kind `MASTER` | `JOB`
- `ResumeDiff` — structured change list
- `JobTarget` — pasted JD, extracted requirements
- `GenerationJob` / `SyncJob` — status machine

Indexes: `userId` on all tenant tables; unique `(userId, canonicalUrl)` on merged PRs; unique `(userId)` on profile/template.

**Authorization:** every query includes `userId` from session. No IDOR via sequential IDs (use `cuid`).

## 4. API design

Prefer server actions for mutations; Route handlers for OAuth callbacks, file download (authenticated), and webhooks.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/resume/upload` | Multipart upload |
| GET | `/api/resume/file/:versionId` | Authenticated PDF stream |
| GET | `/api/auth/*` | Auth.js |
| POST | `/api/github/sync` | Enqueue/run sync |
| GET | `/api/health` | Liveness |

Server actions (selected): `confirmExtraction`, `updateEntity`, `approveInbox`, `generateResume`, `analyzeAts`, `createJobTarget`, `deleteAccount`.

Errors: `{ code, message, retryable }` — no stack traces or tokens to client.

## 5. Authentication

- Auth.js JWT or database sessions (database sessions preferred so GitHub token revocation is immediate).
- GitHub OAuth scopes: `read:user`, `user:email`, `read:org` if needed for private org membership **only when user consents**. Public merged PRs use Search API + user events with `public_repo` default.
- Account linking: GitHub identity = app user.
- Dev mode: `AUTH_DEV_MODE=true` enables a clearly labeled “Continue in development mode” that creates a local user **without** calling GitHub. Mock adapter is used; UI banner required.

## 6. GitHub integration

See `docs/GITHUB_INTEGRATION.md`. Tokens encrypted at rest (`TOKEN_ENCRYPTION_KEY`). Never in logs, URLs, HTML, or PDFs.

## 7. PDF generation

See `docs/RESUME_ENGINE.md`.

Pipeline:

1. Load `TemplateProfile` + approved entities + ranking plan.
2. Render semantic HTML with CSS variables from the profile (fonts, margins, sizes, colors, columns).
3. Playwright `page.pdf({ width, height, margin: 0 })` matching original page box.
4. Validate page count === 1; if not, run fitting loop; if still not, fail closed and return fit report.
5. Store PDF; create `ResumeVersion`.

## 8. AI

- Server-only. Structured JSON via schema. Zod parse; on failure retry once then heuristic extract.
- Prompts never instruct fabrication of metrics.
- If `GROQ_API_KEY` missing, extractors use regex/heuristics; inbox NLP returns “AI unavailable” with manual form.

## 9. Security

- File size cap 8 MB; MIME + extension + magic bytes.
- Parse in isolated functions; no `eval`; DOCX zip-slip protection (ignore paths with `..`).
- Path-traversal-safe storage: `storage/users/{userId}/...` only.
- CSRF: Next.js server actions + Auth.js.
- Rate limit sync and generate per user.
- Account deletion: files + tokens + rows.
- CSP headers; disable indexing of `/api/resume/file`.

## 10. Deployment

- Node 20+.
- Env: `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `AUTH_URL`, `TOKEN_ENCRYPTION_KEY`, `GROQ_API_KEY` (optional), `GROQ_MODEL`, `GROQ_BASE_URL`, `AUTH_DEV_MODE`, `PLAYWRIGHT_BROWSERS_PATH` as needed.
- Supabase Postgres (SQL editor migration or `prisma db push`); no local container required.
- Never commit `.env`. Provide `.env.example`.

## 11. Technical constraints

- One PDF page on export — engine-enforced, not CSS `overflow:hidden` clipping.
- Template fidelity is best-effort with explicit limitation codes (`FONT_UNAVAILABLE`, `SCANNED_IMAGE`, `COMPLEX_VECTOR`, `MULTI_COLUMN_UNSTABLE`).
- GitHub Search API max 1000 results; document truncation in sync summary.
- Generation must work without AI keys (degraded NLP).
- Tests must not call live GitHub or live OpenAI (mocks).

## 12. Difficult requirements and mitigations

| Risk | Mitigation |
| --- | --- |
| Pixel-perfect PDF reconstruction | Template profile + HTML/CSS reconstruction; limitation banners |
| Merged PR attribution | Search `is:pr is:merged author:{login}` + GraphQL fallback; store HTML URL as identity |
| Fonts | Prefer original named fonts; fallback stack documented in profile; embed web-safe + uploaded font files if extractable |
| One-page vs content | Ranked drop list requiring approval for high-importance entities |
| Playwright in serverless | Document Node server deployment; local Chromium in Docker image |

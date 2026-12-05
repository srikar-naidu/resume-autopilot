# Product Requirements Document — Resume Autopilot

## 1. Problem statement

Maintaining a resume is repetitive, error-prone, and disconnected from real career activity. People rewrite the same document for every job, forget recent achievements, invent or omit metrics, and lose formatting when they copy content into a new template.

Resume Autopilot treats a resume as a **generated, one-page document** produced from a structured career record. The user uploads an existing resume once. The product extracts entities, preserves the original template, syncs evidence-backed GitHub activity, accepts manual achievements with approval, and regenerates a faithful one-page PDF.

## 2. Target users

Primary: software engineers and technical students who already have a resume PDF or DOCX and a GitHub account.

Secondary: early-career professionals who need ATS-friendly updates without a designer.

Not primary: recruiters, enterprise HR suites, or users who want multi-page CVs or creative portfolio sites.

## 3. Goals

1. Upload PDF/DOCX once; extract a typed career record (not raw text as source of truth).
2. Preserve the original resume template as closely as technically possible.
3. Sync GitHub activity (contributions, merged PRs by organization, languages, notable PRs) without token pasting in the UI.
4. Let users add achievements in natural language; require approval before resume inclusion.
5. Generate strictly one-page, selectable, readable PDFs.
6. Score ATS compatibility transparently (internal checks, not vendor ATS prediction).
7. Keep version history and diffs; support job-specific variants without fabricating experience.
8. Isolate user data; never silently overwrite fixed personal information.

## 4. Non-goals

- Predicting commercial ATS vendor scores (Workday, Greenhouse, Taleo, etc.).
- Multi-page CVs, academic CVs, or visual portfolios.
- Automatically applying to jobs.
- Silently inventing metrics, skills, titles, or employment.
- Replacing the original template with a generic “modern” design.
- Asking users to paste GitHub PATs into ordinary form fields.
- Building a general-purpose document editor (Word/Google Docs clone).

## 5. Information classes

| Class | Examples | Mutation rule |
| --- | --- | --- |
| Fixed | Name, email, phone, college, degree, graduation year, location, personal links | Unchanged unless the user explicitly edits |
| Dynamic | GitHub contribution counts, merged PRs, orgs, repo languages | Synced from sources; stats may update; narrative bullets still need approval when they change resume content |
| User-managed | Skills, projects, certs, hackathons, leadership, internships, awards, coursework | User creates/edits; AI may suggest |
| AI suggestions | Extracted entities, bullets, skill inferences | Never applied without user accept (except purely mechanical formatting within an already-approved item) |
| Verified evidence | Merged PR URLs, uploaded certificates | Prefer over unverified claims in ranking |
| Unverified claims | User-typed achievements without evidence | Allowed in record; flagged in ATS/evidence quality |

The product must **never** silently overwrite fixed fields or invent career achievements.

## 6. Features

### 6.1 Authentication

- Sign in with GitHub OAuth (primary).
- Session-based auth; user-scoped data.
- Development mode when OAuth credentials are missing (clearly labeled; mock GitHub only).

### 6.2 Resume upload and parsing

- Accept PDF and DOCX, size-limited, MIME/magic validated.
- Extract personal info, education, skills, projects, experience, achievements, certifications.
- Capture section order and a **template profile** (geometry, fonts, colors, columns, bullets, spacing).
- Present an extraction review UI before confirming the initial career record.

### 6.3 Career record

Typed entities with stable IDs:

- `id`, `type`, `title`, `description`
- `startDate` / `endDate` / `completedAt` where relevant
- `source` (`upload` | `github` | `manual` | `ai_suggestion`)
- `evidenceUrl` or uploaded evidence
- `verificationStatus`, `approvalStatus`, `updatedAt`

Entity types include: profile (fixed), education, skill, project, experience, achievement, certification, contribution (merged PR / notable GitHub work).

### 6.4 Template preservation

- DOCX: manipulate styles and content; keep structure.
- PDF: analyze positions/fonts; reconstruct regions; do not overlay garbled text.
- If fidelity cannot be guaranteed, surface a limitation and produce the closest faithful result — never silently switch to a generic template.

### 6.5 GitHub integration

- Official GitHub API via OAuth or GitHub App; tokens server-side only.
- Collect contribution counts, merged PR totals, PRs grouped by organization, repos, languages, notable merged PRs.
- User-selectable time period.
- Do not treat contribution count, merged PR count, commit count, and repo count as interchangeable.
- Prominent **Sync GitHub** with summary, last-synced time, history, rate-limit handling, incremental sync, deduplication.

### 6.6 Achievement inbox

- Natural language intake → structured suggestion.
- Accept / edit / reject / save for later.
- Manual forms for projects, skills, certs, awards, hackathons, internships, leadership, courses.
- Skills inferred from projects are **suggestions**, not auto-claimed mastery.

### 6.7 Content engine

Rank by relevance, recency, strength, evidence, preferences, one-page limits, optional target role.

Actions: add, replace older item, merge, keep in record but exclude from resume, ask user.

Bullets: ATS-friendly, fact-only. No invented metrics, tech, or responsibilities.

### 6.8 One-page engine

Export is invalid unless page count is exactly 1. Fitting: shorten, merge, prioritize, then ask user before dropping important items. Do not shrink fonts below template minimum, crush margins, clip, or hide overflow.

### 6.9 ATS quality engine

Internal score 0–100 with explanations (what was checked, what failed, why it matters, how to improve). Optional improve loop: generate → analyze → suggest → regenerate → reanalyze. Stop anytime. No fabricated keywords or experience.

### 6.10 Versions, diff, job tailoring

Every successful generation is a new version. Diff shows added/removed/updated items and ATS delta. Job paste creates a **separate** tailored version from approved record only.

### 6.11 Application surfaces

Dashboard, My Career Record, GitHub Integration, Achievement Inbox, Resume Editor, Resume Preview (actual PDF), ATS Quality, Resume History, Job Tailoring, Settings.

Dashboard: status, last sync, pending approvals, quality score, version, recent changes, **Sync and Update Resume**.

## 7. Functional requirements

| ID | Requirement |
| --- | --- |
| FR-01 | User can register/sign in; all career data is user-scoped. |
| FR-02 | User can upload PDF or DOCX resume (validated type/size). |
| FR-03 | Parser produces typed entities + template profile + section order. |
| FR-04 | User can edit extraction before confirming the career record. |
| FR-05 | Fixed fields do not change except via explicit user edit. |
| FR-06 | Generated resume uses stored template profile, not a stock layout (unless user was warned of fidelity limits). |
| FR-07 | GitHub connect uses OAuth; no PAT text field in production UI. |
| FR-08 | Sync fetches, diffs, dedupes, updates dynamic stats, proposes resume changes. |
| FR-09 | Merged PRs counted only when `merged`; grouped by owning organization; personal repos labeled separately. |
| FR-10 | Inbox supports NLP extract + CRUD + approval states. |
| FR-11 | Content engine never includes unapproved important changes. |
| FR-12 | Export blocked unless PDF page count is 1 and validation passes (or user acknowledges unfixable layout with explicit override — default is block). |
| FR-13 | ATS score is explained; improvement loop does not fabricate. |
| FR-14 | Versions are immutable blobs; previous PDFs remain downloadable. |
| FR-15 | Job-specific resumes stored separately from master. |
| FR-16 | User can delete account data (files, tokens, records). |
| FR-17 | Preview shows the generated PDF (or raster of that PDF), not a divergent HTML mock. |

## 8. Non-functional requirements

- **Accuracy:** Prefer omission over fabrication.
- **Latency:** Upload parse target < 30s for typical 1-page PDF; GitHub sync may be longer with progress.
- **Security:** AuthZ on every mutation; private file storage; no public object URLs for resumes.
- **Privacy:** Do not log resume bodies, tokens, or PII by default.
- **Reliability:** Partial GitHub sync recoverable; failed generation does not delete last good version.
- **Accessibility:** Keyboard operable, labeled controls, sufficient contrast (see DESIGN.md).
- **Observability:** Structured errors without sensitive payloads.

## 9. Acceptance criteria

Mapped to master prompt Phase 15:

1. Upload existing resume (PDF/DOCX).
2. Extract and structure information into entities.
3. User can correct extracted data.
4. Original template preserved (or explicit fidelity warning).
5. GitHub connected securely (OAuth).
6. Contribution data synchronizable.
7. Merged PR counts accurate and grouped by organization.
8. New GitHub activity detected without duplicates.
9. Manual achievements and projects.
10. Approve/reject new information.
11. Generate updated resume.
12. Updated resume retains original template.
13. Exported resume is exactly one page.
14. PDF readable and selectable.
15. ATS checks with transparent explanations.
16. Quality improvements without fabrication.
17. Versions preserved.
18. Resume Diff accurate.
19. Job-specific generation from verified record only.
20. Security/authorization isolation.

## 10. Success metrics

- Time from upload to first confirmed career record < 10 minutes.
- Share of exports that pass one-page validation on first approved generation.
- Duplicate GitHub contribution rate after sync ≈ 0 for identical PR URLs.
- Zero incidents of cross-user file access.
- User-reported “silent overwrite of name/contact” = 0.
- ATS score changes after improve-loop attributable to listed checks only.

## 11. Risks (product)

- Exact PDF template reconstruction is technically hard; product must be honest about fidelity.
- GitHub search/PR APIs are rate-limited; org-level merged PR stats may be incomplete with a clear partial-sync state.
- AI extraction can hallucinate; review UI is mandatory.
- One-page + template fidelity can conflict; user choice beats silent dropping.

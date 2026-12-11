# Application flow — Resume Autopilot

## 1. High-level journey

```mermaid
flowchart TD
  A[Land / Sign in] --> B{Has resume?}
  B -->|No| C[Upload PDF or DOCX]
  C --> D[Parse + template profile]
  D --> E[Review and correct extraction]
  E --> F[Confirm career record]
  B -->|Yes| G[Dashboard]
  F --> G
  G --> H[Connect GitHub]
  G --> I[Achievement inbox]
  G --> J[Edit career record]
  G --> K[Sync and Update Resume]
  K --> L[Diff + approvals]
  L --> M[Generate one-page PDF]
  M --> N[Validate PDF]
  N --> O[ATS analysis]
  O --> P[Preview and export]
  P --> Q[Version history]
  G --> R[Paste job description]
  R --> M
```

## 2. Onboarding and auth

1. Unauthenticated users see a focused landing: product promise, one-page + template preservation, GitHub evidence.
2. **Continue with GitHub** (OAuth) or **Development mode** (only if `AUTH_DEV_MODE=true`, banner visible).
3. After login, if no `ResumeDocument`, force onboarding upload. Otherwise Dashboard.

## 3. Resume upload

1. Drag-and-drop PDF/DOCX (max 8 MB).
2. Server validates type/size/magic bytes; stores under user prefix.
3. Parser extracts entities + section order + template profile.
4. Review screen: left original preview, right structured fields grouped Fixed / Experience / Projects / Skills / Education / Other.
5. User edits, then **Confirm career record**. Creates `CareerEntity` rows (`approvalStatus=approved` for user-confirmed extraction).
6. Errors: unsupported encrypted PDF, scanned-only, corrupt DOCX — actionable messages, no silent generic template.

## 4. Extraction and template

- Parser never auto-publishes a generated resume without confirm.
- Template profile stored and reused for every later generation.
- Limitation codes shown if reconstruction will be approximate.

## 5. GitHub connection and sync

```mermaid
sequenceDiagram
  participant U as User
  participant App as Next.js server
  participant GH as GitHub API
  U->>App: Connect GitHub
  App->>GH: OAuth
  GH-->>App: tokens
  App->>App: encrypt tokens
  U->>App: Sync GitHub (period)
  App->>GH: user, repos, search merged PRs paginated
  GH-->>App: pages
  App->>App: upsert PRs, stats, inbox suggestions
  App-->>U: Sync summary + last synced
```

- Prominent **Sync GitHub** on Dashboard and GitHub page.
- Summary example: “4 new merged PRs, 2 organizations updated, 1 new repository, 3 achievements suggested.”
- Dynamic stats update. Languages found in newly created public repositories appear as unverified inbox questions with repository links; users explicitly confirm before a skill enters the career record. Language detection alone never claims authorship or mastery, and suggestions are never auto-written into the PDF. The initial scan considers repositories created in the previous 30 days; later scans consider repositories created since the previous sync.

## 6. Manual additions and inbox

1. User types natural language or uses a type-specific form.
2. System returns structured `InboxItem` (type, title, org, date, description, technologies, evidence URL, suggested bullet).
3. Actions: Accept (creates/updates entity approved), Edit then accept, Reject, Save for later (`deferred`).
4. New skills from projects = suggestions with evidence pointers.

## 7. Approval before generation

**Sync and Update Resume**:

1. Run GitHub sync if connected (optional skip).
2. Collect pending inbox items that affect layout.
3. Content engine produces a plan (include/replace/merge/exclude).
4. User approves removals of important items if required for one-page fit.
5. Generate → validate → ATS → save version.

## 8. Generation, ATS, preview, export

1. Engine ranks content into template sections.
2. Render HTML from template profile; Playwright PDF.
3. Validator: page count, extractable text, overlap heuristics, link presence.
4. ATS score with per-check explanations.
5. Optional improve loop (formatting/wording only, no new facts).
6. Preview: embed stored PDF. Compare original vs new vs versions.
7. Download streams via authenticated route.

## 9. Job tailoring

1. Paste JD → extract required skills/qualifications (AI or keyword heuristic).
2. Rank approved entities vs JD; no new facts.
3. Generate `ResumeVersion.kind = JOB` linked to `JobTarget`.
4. Master version unchanged.

## 10. Settings

- Edit fixed profile fields (explicit).
- Disconnect GitHub / revoke.
- Theme.
- Delete all data.

## 11. Empty, loading, error

- Empty career: CTA to upload.
- Sync in progress: non-blocking banner + disable duplicate sync.
- Rate limit: show reset time; retryable.
- Generation failure: keep last good version; show fit report.

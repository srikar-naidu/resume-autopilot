# Testing strategy — Resume Autopilot

## Principles

- Prefer tests that lock product rules: no fabrication, one page, metric labels, tenant isolation, template not silently replaced.
- No live GitHub or live AI in CI. Mock network.
- Do not assert on exact commercial ATS vendor scores.

## Unit tests (Vitest)

| Area | Assertions |
| --- | --- |
| PDF/DOCX heuristics | Fixture text → email, sections, skills split |
| Template profile | Margins/fonts extracted or defaulted with limitation codes |
| Fixed field guard | Updating name via entity patch without profile path throws |
| GitHub grouping | Org vs personal vs other-user owners |
| PR dedup | Same `html_url` upserts once |
| Metric mapping | Contribution vs merged PR vs repo counts stay distinct |
| Ranking | Higher evidence + recency wins; `includeInResume=false` excluded |
| Bullets | Output cannot contain digits not in input entity |
| Fit planner | Produces drop list; never suggests font < min |
| ATS | Missing email lowers score; explanations present |
| AI Zod | Extra hallucinated `revenue` field stripped |
| Inbox skill | Project tech does not auto-approve skill entities |
| Job tailor | Cannot introduce skill not in approved record |

## Integration tests

- Confirm extraction creates entities with `userId`.
- Upload rejected for `.exe` and oversized files.
- File download as another user → 401/403.
- Sync mock inserts PRs; second sync does not duplicate.
- Generation creates `ResumeVersion` and does not delete previous.

Use a test database or Prisma transactional rollback. If Postgres is unavailable in the environment, run pure unit tests and document skip.

## End-to-end (Playwright)

Happy path (dev mode):

1. Dev sign-in.
2. Upload fixture PDF/DOCX.
3. Edit a field; confirm.
4. Open GitHub page; sync mock; see summary.
5. Add inbox achievement; accept.
6. Generate resume; preview iframe loads application/pdf.
7. ATS page shows numeric score and check list.
8. History shows version 1.
9. Job tailor paste; new version kind job.

Cover error: upload `.txt` shows validation error.

## PDF validation tests

Helper `validateResumePdf(bytes)`:

- `pageCount === 1`
- extracted text includes user name
- extracted length above threshold
- no `OVERFLOW` if engine reported fit
- links (if any) are `http(s)` or `mailto`

Golden: generate from a fixture profile and snapshot extracted text (not binary PDF, which is brittle).

## Security tests

- Unauthenticated `/api/resume/upload` → 401.
- Object ID from user A not readable by B.
- Encrypted token roundtrip; plaintext token not in JSON API responses (`expect(body).not.toMatch(/ghp_/)`).
- Account deletion removes files.

## Acceptance scenarios (manual + e2e where possible)

Correspond to PRD §9 / Phase 15. Checklist lives in TRACKER. For each:

- Steps, expected, evidence (screenshot or test name).

## Running tests

```
npm test           # vitest
npx playwright test
```

CI should run vitest always. Playwright and Chromium PDF tests are optional until browsers are cached.

## Out of scope

- Pixel-perfect visual diffs of third-party resume templates.
- Load testing GitHub’s API.

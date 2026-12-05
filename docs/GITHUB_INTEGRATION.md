# GitHub integration specification

## 1. Authentication

- **Production:** Auth.js GitHub OAuth. User never pastes a PAT into a normal input.
- **Scopes:** `read:user`, `user:email`. Optional `read:org` only with copy explaining it is for org membership visibility — public PR search works without it.
- Store `access_token` (and refresh if provided) encrypted with AES-256-GCM using `TOKEN_ENCRYPTION_KEY`. Decrypt only on server during sync.
- Disconnect: delete tokens, keep already-imported entities unless user asks to remove GitHub-sourced items.
- **Dev mode:** `src/lib/github/mock.ts` returns a fixture graph. Banner: “Development mode — GitHub data is simulated.”

Tokens must not appear in: client bundles, query strings, resume PDFs, `console.log`, error reports.

## 2. API usage

Prefer REST + Search; GraphQL optional for user login and rate limit extras.

| Data | Endpoint / method | Notes |
| --- | --- | --- |
| Identity | `GET /user` | login, id, html_url |
| Events/contrib heuristic | `GET /users/{login}/events` | Not the 365-day graph; do not label as contribution graph total unless using a documented approximation |
| Repos | `GET /user/repos` | Paginate; `affiliation=owner,collaborator,organization_member` |
| Languages | `GET /repos/{owner}/{repo}/languages` | Cache by `pushed_at` |
| Merged PRs | Search `GET /search/issues?q=is:pr+is:merged+author:{login}` | Paginate; 100 per page; max ~1000 |
| PR detail | `GET /repos/{owner}/{repo}/pulls/{n}` | `merged_at`, `base.repo.owner` |
| Contribution calendar | GraphQL `contributionsCollection` if token allows | Separate metric |

If GraphQL contributions unavailable, **do not** fill contribution count from merged PR count. Show “Contribution calendar unavailable” rather than a wrong number.

## 3. Metric definitions (non-interchangeable)

| Metric | Definition |
| --- | --- |
| `contributionCount` | GitHub contributions in selected period (calendar), if API provides it |
| `mergedPullRequestCount` | PRs with `merged=true` / `merged_at` set, authored by user |
| `commitCount` | Only if explicitly fetched (not default); otherwise omit |
| `repositoryCount` | Distinct repos with a merged PR or owner/collaborator activity in period |

UI labels must use these words. Never “X contributions” meaning merged PRs.

## 4. Organization-level merged PRs

For each merged PR:

1. Canonical identity = `html_url` (unique per user).
2. Owner = `base.repo.owner`.
3. If `owner.type === Organization` → group key `org:{login}`.
4. If `User` and login === authenticated user → `personal`.
5. If `User` and login !== user → `user:{login}` (contributed to another person).
6. Count only merged. Do not count comments, reviews, closed-unmerged, or issue activity.
7. Store `title`, `repoFullName`, `orgLogin`, `mergedAt`, `htmlUrl`, `additions/deletions` if present (optional, never fabricate).

Do not assume pushing to a repo equals an organization contribution.

## 5. Notable PRs

Rank for inbox suggestions: recency, files changed, repo stars if cheap to fetch, presence of description. Suggest a bullet only from PR title + repo + org — no fake impact.

## 6. Period selection

User picks: last 90 days, last 365 days, all available (search-capped). Filter `mergedAt` client-side after fetch, or add `merged:>=YYYY-MM-DD` to search. Store period on `GithubContributionStat`.

## 7. Pagination and rate limits

- Follow `Link` headers; loop until none or cap.
- On HTTP 403/429: read `X-RateLimit-Reset`; persist `SyncRun.status=rate_limited`; surface reset time; do not busy-loop.
- Secondary rate limits: exponential backoff 1s, 2s, 4s (max 3).
- Search API timeout/incomplete_results: set `truncated=true`.

## 8. Incremental sync

- Save `lastSearchUpdatedAt` cursor: next search `updated:>=cursor` when applicable.
- Upsert PRs by `htmlUrl`.
- Do not delete PRs that disappear from a truncated search.
- Languages: refresh repos whose `pushed_at` changed.

## 9. Sync behavior (product)

Button **Sync GitHub**:

1. Fetch identity, repos page 1…n, merged PRs page 1…n, languages for changed repos, contribution calendar if available.
2. Diff vs DB.
3. Upsert stats + `MergedPullRequest`.
4. Create inbox items for new notable PRs / new orgs (dedupe `sourceKey`).
5. Summary: new PRs, orgs updated, new repos, suggestions created.
6. `lastSyncedAt = now()`.

Important resume bullets are **not** auto-replaced.

## 10. Edge cases

| Case | Behavior |
| --- | --- |
| User renamed GitHub login | Re-fetch `/user`; keep PRs by URL |
| Forked repo PRs | Owner is upstream `base.repo.owner` |
| Private org PRs without scope | Omitted; message to grant `read:org` / repo scope |
| Bot accounts | Still count if authored by user |
| Duplicate search results | Dedupe URL |
| Empty account | Zero stats, empty state CTA |
| Token revoked | `status=reauth_required` |
| Dev mock | Same shapes as live client |

## 11. Security

- Server-only module `src/lib/github/client.ts`.
- Sanitize GitHub user bio/text before storing (length limits).
- Do not proxy arbitrary GitHub HTML into the app (XSS).

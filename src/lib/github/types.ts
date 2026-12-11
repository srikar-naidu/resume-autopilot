export type MergedPrRecord = {
  htmlUrl: string;
  title: string;
  repoFullName: string;
  orgLogin: string;
  ownerType: "Organization" | "User";
  groupKey: string;
  mergedAt: string | null;
};

export type GithubRepositoryLanguages = {
  repoFullName: string;
  htmlUrl: string;
  createdAt: string;
  languages: string[];
};

export type GithubSyncSnapshot = {
  login: string;
  githubUserId: string;
  contributionCount: number | null;
  mergedPullRequestCount: number;
  commitCount: number | null;
  repositoryCount: number;
  languageCounts: Record<string, number>;
  repositoryLanguages: GithubRepositoryLanguages[];
  pullRequests: MergedPrRecord[];
  truncated: boolean;
  usedMock: boolean;
};

export type GithubClient = {
  fetchSnapshot: (opts: { periodDays: number | null; token?: string; since?: string }) => Promise<GithubSyncSnapshot>;
};

export function groupKeyForOwner(ownerLogin: string, ownerType: string, userLogin: string) {
  if (ownerType === "Organization") return `org:${ownerLogin}`;
  if (ownerLogin.toLowerCase() === userLogin.toLowerCase()) return "personal";
  return `user:${ownerLogin}`;
}

export function orgGroups(prs: { groupKey: string; orgLogin: string; htmlUrl: string }[]) {
  const map = new Map<string, { label: string; count: number }>();
  for (const pr of prs) {
    const label =
      pr.groupKey === "personal"
        ? "Personal repositories"
        : pr.groupKey.startsWith("user:")
          ? `User: ${pr.orgLogin}`
          : pr.orgLogin;
    const cur = map.get(pr.groupKey) ?? { label, count: 0 };
    cur.count += 1;
    map.set(pr.groupKey, cur);
  }
  return [...map.entries()].map(([key, v]) => ({ key, ...v }));
}

/**
 * The organizations a user has landed merged PRs in, ranked by count.
 * Personal repositories and other users' repositories are deliberately excluded —
 * only real GitHub organizations count.
 */
export function topOrgContributions(
  prs: { ownerType: string; orgLogin: string }[],
  limit = 3,
): { login: string; label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const pr of prs) {
    if (pr.ownerType !== "Organization") continue;
    counts.set(pr.orgLogin, (counts.get(pr.orgLogin) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([login, count]) => ({ login, label: prettyOrgLabel(login), count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, limit);
}

/** "Open source: 52 merged PRs to Codercops, 3 merged PRs to Kestra and 2 merged PRs to Spark" */
export function formatOpenSourceLine(orgs: { label: string; count: number }[]): string {
  if (!orgs.length) return "";
  const parts = orgs.map((o) => `${o.count} merged PR${o.count === 1 ? "" : "s"} to ${o.label}`);
  const tail = parts.pop() as string;
  return `Open source: ${parts.length ? `${parts.join(", ")} and ${tail}` : tail}`;
}

/**
 * The open-source line as styled segments for the resume overlay: a bold "Open source:"
 * label (matching the other bold labels in ACHIEVEMENTS) followed by regular body text.
 */
export function openSourceLineSegments(
  orgs: { label: string; count: number }[],
): { text: string; bold?: boolean }[] {
  const line = formatOpenSourceLine(orgs);
  if (!line) return [];
  const label = "Open source:";
  return [{ text: "• " }, { text: label, bold: true }, { text: line.slice(label.length) }];
}

function prettyOrgLabel(login: string) {
  return login
    .replace(/[-_]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

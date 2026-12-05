export type MergedPrRecord = {
  htmlUrl: string;
  title: string;
  repoFullName: string;
  orgLogin: string;
  ownerType: "Organization" | "User";
  groupKey: string;
  mergedAt: string | null;
};

export type GithubSyncSnapshot = {
  login: string;
  githubUserId: string;
  contributionCount: number | null;
  mergedPullRequestCount: number;
  commitCount: number | null;
  repositoryCount: number;
  languageCounts: Record<string, number>;
  pullRequests: MergedPrRecord[];
  truncated: boolean;
  usedMock: boolean;
};

export type GithubClient = {
  fetchSnapshot: (opts: { periodDays: number | null; token?: string }) => Promise<GithubSyncSnapshot>;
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

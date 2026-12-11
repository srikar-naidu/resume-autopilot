import { groupKeyForOwner, type GithubClient, type GithubSyncSnapshot } from "@/lib/github/types";

const LOGIN = "dev-engineer";

const RAW = [
  {
    htmlUrl: "https://github.com/acme-labs/platform/pull/412",
    title: "Add idempotent billing webhook handler",
    repoFullName: "acme-labs/platform",
    orgLogin: "acme-labs",
    ownerType: "Organization" as const,
    mergedAt: "2026-10-12T00:00:00.000Z",
  },
  {
    htmlUrl: "https://github.com/acme-labs/platform/pull/390",
    title: "Fix race in job scheduler retries",
    repoFullName: "acme-labs/platform",
    orgLogin: "acme-labs",
    ownerType: "Organization" as const,
    mergedAt: "2026-08-02T00:00:00.000Z",
  },
  {
    htmlUrl: "https://github.com/open-tools/cli/pull/88",
    title: "Support streaming JSON logs",
    repoFullName: "open-tools/cli",
    orgLogin: "open-tools",
    ownerType: "Organization" as const,
    mergedAt: "2026-05-20T00:00:00.000Z",
  },
  {
    htmlUrl: "https://github.com/dev-engineer/resume-autopilot/pull/1",
    title: "Initial resume parser",
    repoFullName: "dev-engineer/resume-autopilot",
    orgLogin: "dev-engineer",
    ownerType: "User" as const,
    mergedAt: "2026-11-01T00:00:00.000Z",
  },
];

export const mockGithubClient: GithubClient = {
  async fetchSnapshot({ periodDays }) {
    const cutoff = periodDays
      ? Date.now() - periodDays * 24 * 60 * 60 * 1000
      : 0;
    const pullRequests = RAW.filter((pr) => {
      if (!cutoff) return true;
      return pr.mergedAt ? new Date(pr.mergedAt).getTime() >= cutoff : true;
    }).map((pr) => ({
      ...pr,
      groupKey: groupKeyForOwner(pr.orgLogin, pr.ownerType, LOGIN),
    }));

    const snapshot: GithubSyncSnapshot = {
      login: LOGIN,
      githubUserId: "0",
      contributionCount: 842,
      mergedPullRequestCount: pullRequests.length,
      commitCount: null,
      repositoryCount: new Set(pullRequests.map((p) => p.repoFullName)).size,
      languageCounts: { TypeScript: 12, Python: 3, Go: 1 },
      repositorySkills: [
        {
          repoFullName: "dev-engineer/learning-rust",
          htmlUrl: "https://github.com/dev-engineer/learning-rust",
          languages: ["Rust"],
          topics: ["rust", "cli"],
        },
        {
          repoFullName: "dev-engineer/resume-autopilot",
          htmlUrl: "https://github.com/dev-engineer/resume-autopilot",
          languages: ["TypeScript"],
          topics: ["reactjs", "next.js"],
        },
      ],
      pullRequests,
      truncated: false,
      usedMock: true,
    };
    return snapshot;
  },
};

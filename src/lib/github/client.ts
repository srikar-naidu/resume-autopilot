import {
  groupKeyForOwner,
  type GithubClient,
  type GithubRepositorySkills,
  type MergedPrRecord,
} from "@/lib/github/types";

const API = "https://api.github.com";

async function gh<T>(token: string, path: string): Promise<{ data: T; truncated: boolean; status: number; reset?: number }> {
  const res = await fetch(`${API}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "resume-autopilot",
    },
  });
  const reset = Number(res.headers.get("x-ratelimit-reset") || 0);
  if (res.status === 403 || res.status === 429) {
    const err = new Error("GitHub rate limited");
    (err as Error & { code?: string; reset?: number }).code = "rate_limited";
    (err as Error & { reset?: number }).reset = reset;
    throw err;
  }
  if (res.status === 401) {
    const err = new Error("GitHub token expired");
    (err as Error & { code?: string }).code = "reauth_required";
    throw err;
  }
  const data = (await res.json()) as T;
  return { data, truncated: false, status: res.status, reset };
}

type SearchIssue = {
  html_url: string;
  title: string;
  pull_request?: { url: string };
  repository_url: string;
  closed_at?: string;
};

export const liveGithubClient: GithubClient = {
  async fetchSnapshot({ periodDays, token }) {
    if (!token) throw new Error("Missing GitHub token");
    const me = await gh<{ login: string; id: number }>(token, "/user");
    const login = me.data.login;

    let q = `is:pr is:merged author:${login}`;
    if (periodDays) {
      const since = new Date(Date.now() - periodDays * 86400000).toISOString().slice(0, 10);
      q += ` merged:>=${since}`;
    }

    const pullRequests: MergedPrRecord[] = [];
    let truncated = false;
    let page = 1;
    while (page <= 10) {
      const search = await gh<{
        items: SearchIssue[];
        incomplete_results?: boolean;
        total_count?: number;
      }>(token, `/search/issues?q=${encodeURIComponent(q)}&per_page=100&page=${page}`);
      if (search.data.incomplete_results) truncated = true;
      const items = search.data.items ?? [];
      for (const item of items) {
        const repoFullName = (item.repository_url || "").replace("https://api.github.com/repos/", "");
        const owner = repoFullName.split("/")[0] || "";
        const ownerTypeGuess = owner.includes("-org") ? "Organization" : "User";
        let ownerType: "Organization" | "User" = ownerTypeGuess;
        try {
          const ownerRes = await gh<{ type: string; login: string }>(token, `/users/${owner}`);
          ownerType = ownerRes.data.type === "Organization" ? "Organization" : "User";
        } catch {
          /* keep guess */
        }
        pullRequests.push({
          htmlUrl: item.html_url,
          title: item.title,
          repoFullName,
          orgLogin: owner,
          ownerType,
          groupKey: groupKeyForOwner(owner, ownerType, login),
          mergedAt: item.closed_at ?? null,
        });
      }
      if (items.length < 100) break;
      if ((search.data.total_count ?? 0) > 1000) truncated = true;
      page += 1;
    }

    const unique = new Map(pullRequests.map((p) => [p.htmlUrl, p]));
    const uniq = [...unique.values()];
    const repos = new Set(uniq.map((p) => p.repoFullName));

    let contributionCount: number | null = null;
    try {
      const gql = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Agent": "resume-autopilot",
        },
        body: JSON.stringify({
          query: `query { viewer { contributionsCollection { contributionCalendar { totalContributions } } } }`,
        }),
      });
      if (gql.ok) {
        const body = (await gql.json()) as {
          data?: { viewer?: { contributionsCollection?: { contributionCalendar?: { totalContributions: number } } } };
        };
        contributionCount =
          body.data?.viewer?.contributionsCollection?.contributionCalendar?.totalContributions ?? null;
      }
    } catch {
      contributionCount = null;
    }

    const languageCounts: Record<string, number> = {};
    const languagesByRepo = new Map<string, Record<string, number>>();
    const sampleRepos = [...repos].slice(0, 15);
    for (const full of sampleRepos) {
      try {
        const langs = await gh<Record<string, number>>(token, `/repos/${full}/languages`);
        languagesByRepo.set(full, langs.data);
        for (const [lang, bytes] of Object.entries(langs.data)) {
          languageCounts[lang] = (languageCounts[lang] ?? 0) + bytes;
        }
      } catch {
        /* skip */
      }
    }

    type OwnedRepository = { full_name: string; html_url: string; fork: boolean; topics?: string[] };
    const ownedRepos: OwnedRepository[] = [];
    let repositoryPage = 1;
    while (true) {
      const response = await gh<OwnedRepository[]>(
        token,
        `/users/${encodeURIComponent(login)}/repos?type=owner&sort=created&direction=desc&per_page=100&page=${repositoryPage}`,
      );
      if (response.status !== 200 || !Array.isArray(response.data)) {
        throw new Error("Could not inspect your public GitHub repositories.");
      }
      ownedRepos.push(...response.data);
      if (response.data.length < 100) break;
      repositoryPage += 1;
    }

    const repositorySkills: GithubRepositorySkills[] = [];
    const originalRepos = ownedRepos.filter((repo) => !repo.fork);
    for (let index = 0; index < originalRepos.length; index += 10) {
      const batch = originalRepos.slice(index, index + 10);
      const batchSkills = await Promise.all(
        batch.map(async (repo) => {
          let languages = languagesByRepo.get(repo.full_name);
          if (!languages) {
            const response = await gh<Record<string, number>>(token, `/repos/${repo.full_name}/languages`);
            if (response.status !== 200 || !response.data || typeof response.data !== "object") {
              throw new Error(`Could not inspect languages for ${repo.full_name}.`);
            }
            languages = response.data;
            languagesByRepo.set(repo.full_name, languages);
          }
          return {
            repoFullName: repo.full_name,
            htmlUrl: repo.html_url,
            languages: Object.keys(languages),
            topics: Array.isArray(repo.topics) ? repo.topics.filter((topic) => typeof topic === "string") : [],
          };
        }),
      );
      repositorySkills.push(...batchSkills);
    }

    return {
      login,
      githubUserId: String(me.data.id),
      contributionCount,
      mergedPullRequestCount: uniq.length,
      commitCount: null,
      repositoryCount: repos.size,
      languageCounts,
      repositorySkills,
      pullRequests: uniq,
      truncated,
      usedMock: false,
    };
  },
};

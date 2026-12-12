import { ApprovalStatus, EntityType, SourceKind } from "@prisma/client";
import { prisma } from "@/lib/db";
import { encryptSecret } from "@/lib/crypto";
import { liveGithubClient } from "@/lib/github/client";
import { mockGithubClient } from "@/lib/github/mock";
import {
  collectGithubSkillSuggestions,
  filterGithubSkillsNotInResume,
  findStaleGithubSkillSuggestionIds,
  githubSkillSourceKey,
  normalizeSkillName,
} from "@/lib/github/skill-suggestions";
import { getGithubAccessToken } from "@/lib/github/token";
import { isDevelopmentAuthEnabled } from "@/lib/auth-mode";
import type { GithubSyncSnapshot } from "@/lib/github/types";
export { orgGroups } from "@/lib/github/types";

export async function runGithubSync(userId: string, periodDays: number | null = 365) {
  const period = periodDays === null ? "all" : `days:${periodDays}`;
  const connection = await prisma.githubConnection.findUnique({ where: { userId } });
  const account = await prisma.account.findFirst({
    where: { userId, provider: "github" },
  });
  const useMock = isDevelopmentAuthEnabled() && !account?.access_token && !connection?.encryptedToken;

  let snapshot: GithubSyncSnapshot;
  try {
    if (useMock) {
      snapshot = await mockGithubClient.fetchSnapshot({ periodDays });
    } else {
      const access = await getGithubAccessToken(userId);
      if (!access.ok) {
        await prisma.githubSyncRun.create({
          data: {
            userId,
            status: "reauth_required",
            summary: {},
            error: access.message,
          },
        });
        const err = new Error(access.message);
        (err as Error & { code?: string }).code = access.code;
        throw err;
      }
      snapshot = await liveGithubClient.fetchSnapshot({
        periodDays,
        token: access.token,
      });
      await prisma.githubConnection.upsert({
        where: { userId },
        create: {
          userId,
          login: snapshot.login,
          githubUserId: snapshot.githubUserId,
          encryptedToken: encryptSecret(access.token),
        },
        update: {
          login: snapshot.login,
          githubUserId: snapshot.githubUserId,
          lastSyncedAt: new Date(),
        },
      });
    }
  } catch (err) {
    const code = (err as { code?: string }).code;
    const status =
      code === "rate_limited" ? "rate_limited" : code === "reauth_required" ? "reauth_required" : "failed";
    await prisma.githubSyncRun.create({
      data: {
        userId,
        status,
        summary: {},
        error: err instanceof Error ? err.message : "Sync failed",
      },
    });
    throw err;
  }

  const existing = await prisma.mergedPullRequest.findMany({ where: { userId } });
  const existingUrls = new Set(existing.map((p) => p.htmlUrl));
  let newPrs = 0;
  const orgs = new Set<string>();
  const newRepos = new Set<string>();
  const knownRepos = new Set(existing.map((p) => p.repoFullName));

  for (const pr of snapshot.pullRequests) {
    orgs.add(pr.groupKey);
    if (!existingUrls.has(pr.htmlUrl)) {
      newPrs += 1;
      if (!knownRepos.has(pr.repoFullName)) newRepos.add(pr.repoFullName);
    }
    await prisma.mergedPullRequest.upsert({
      where: { userId_htmlUrl: { userId, htmlUrl: pr.htmlUrl } },
      create: {
        userId,
        htmlUrl: pr.htmlUrl,
        title: pr.title,
        repoFullName: pr.repoFullName,
        orgLogin: pr.orgLogin,
        ownerType: pr.ownerType,
        groupKey: pr.groupKey,
        mergedAt: pr.mergedAt ? new Date(pr.mergedAt) : null,
      },
      update: {
        title: pr.title,
        groupKey: pr.groupKey,
        mergedAt: pr.mergedAt ? new Date(pr.mergedAt) : null,
      },
    });
  }

  await prisma.githubContributionStat.upsert({
    where: { userId_period: { userId, period } },
    create: {
      userId,
      period,
      contributionCount: snapshot.contributionCount,
      mergedPullRequestCount: snapshot.mergedPullRequestCount,
      commitCount: snapshot.commitCount,
      repositoryCount: snapshot.repositoryCount,
      languageCounts: snapshot.languageCounts,
    },
    update: {
      contributionCount: snapshot.contributionCount,
      mergedPullRequestCount: snapshot.mergedPullRequestCount,
      commitCount: snapshot.commitCount,
      repositoryCount: snapshot.repositoryCount,
      languageCounts: snapshot.languageCounts,
    },
  });

  const [careerSkills, inboxSkills] = await Promise.all([
    prisma.careerEntity.findMany({
      where: {
        userId,
        type: EntityType.SKILL,
        approvalStatus: ApprovalStatus.approved,
        includeInResume: true,
      },
      select: { title: true },
    }),
    prisma.inboxItem.findMany({
      where: { userId, entityType: EntityType.SKILL },
      select: { id: true, title: true, source: true, sourceKey: true, status: true },
    }),
  ]);
  const suggestions = filterGithubSkillsNotInResume(
    collectGithubSkillSuggestions(snapshot.repositorySkills),
    careerSkills.map((skill) => skill.title),
  );
  const staleSuggestionIds = findStaleGithubSkillSuggestionIds(inboxSkills, suggestions);
  const suggestionsToCreate: typeof suggestions = [];
  const suggestionsToUpdate: { id: string; suggestion: (typeof suggestions)[number] }[] = [];

  for (const suggestion of suggestions) {
    const skillKey = normalizeSkillName(suggestion.name);

    const existingInboxItem = inboxSkills.find((item) => normalizeSkillName(item.title) === skillKey);
    if (existingInboxItem) {
      if (
        existingInboxItem.source === SourceKind.github &&
        (existingInboxItem.status === ApprovalStatus.pending || existingInboxItem.status === ApprovalStatus.deferred)
      ) {
        suggestionsToUpdate.push({ id: existingInboxItem.id, suggestion });
      }
      continue;
    }

    if (inboxSkills.some((item) => item.sourceKey === githubSkillSourceKey(suggestion.name))) continue;
    suggestionsToCreate.push(suggestion);
  }

  const suggestionData = (suggestion: (typeof suggestions)[number]) => ({
    title: suggestion.name,
    description:
      `GitHub found ${suggestion.name} in ${suggestion.repositories.length} of your public repositories. ` +
      `Language and topic signals do not prove you wrote the code or personally used the technology. ` +
      `Did you work with ${suggestion.name} yourself?`,
    technologies: [],
    evidenceUrl: suggestion.repositories[0]?.htmlUrl ?? "",
    sourceKey: suggestion.sourceKey,
    payload: {
      kind: "github_skill_signal",
      category: suggestion.category,
      aliases: suggestion.aliases,
      repositories: suggestion.repositories,
    },
  });

  await Promise.all(
    suggestionsToUpdate.map(({ id, suggestion }) =>
      prisma.inboxItem.update({
        where: { id },
        data: suggestionData(suggestion),
      }),
    ),
  );
  if (staleSuggestionIds.length) {
    await prisma.inboxItem.deleteMany({
      where: { userId, id: { in: staleSuggestionIds } },
    });
  }
  if (suggestionsToCreate.length) {
    await prisma.inboxItem.createMany({
      data: suggestionsToCreate.map((suggestion) => ({
        userId,
        entityType: EntityType.SKILL,
        organization: "",
        date: "",
        suggestedBullet: "",
        source: SourceKind.github,
        status: ApprovalStatus.pending,
        ...suggestionData(suggestion),
      })),
    });
  }

  // The resume's "Open source" line is derived from organization counts at generation
  // time, and there is no page space for a bullet per PR. So GitHub sync never proposes
  // an approval item per merged PR — it only refreshes the numbers. Any per-PR
  // suggestions left behind by earlier syncs are discarded here.
  const cleared = await prisma.inboxItem.deleteMany({
    where: { userId, source: SourceKind.github, sourceKey: { startsWith: "github:pr:" } },
  });

  if (useMock) {
    await prisma.githubConnection.upsert({
      where: { userId },
      create: {
        userId,
        login: snapshot.login,
        githubUserId: snapshot.githubUserId,
        encryptedToken: encryptSecret("mock"),
        lastSyncedAt: new Date(),
      },
      update: {
        login: snapshot.login,
        lastSyncedAt: new Date(),
      },
    });
  } else {
    await prisma.githubConnection.updateMany({
      where: { userId },
      data: { lastSyncedAt: new Date() },
    });
  }

  const summary = {
    newMergedPrs: newPrs,
    organizationsTouched: orgs.size,
    newRepositories: newRepos.size,
    skillSuggestionsCreated: suggestionsToCreate.length,
    skillSuggestionsUpdated: suggestionsToUpdate.length,
    staleSkillSuggestionsCleared: staleSuggestionIds.length,
    clearedSuggestions: cleared.count,
    usedMock: snapshot.usedMock,
    truncated: snapshot.truncated,
    mergedPullRequestCount: snapshot.mergedPullRequestCount,
    contributionCount: snapshot.contributionCount,
    repositoryCount: snapshot.repositoryCount,
    commitCount: snapshot.commitCount,
  };

  await prisma.githubSyncRun.create({
    data: {
      userId,
      status: snapshot.truncated ? "partial" : "succeeded",
      truncated: snapshot.truncated,
      summary,
    },
  });

  return summary;
}


import { ApprovalStatus, EntityType, SourceKind } from "@prisma/client";
import { prisma } from "@/lib/db";
import { encryptSecret } from "@/lib/crypto";
import { liveGithubClient } from "@/lib/github/client";
import { mockGithubClient } from "@/lib/github/mock";
import { getGithubAccessToken } from "@/lib/github/token";
import type { GithubSyncSnapshot } from "@/lib/github/types";
export { orgGroups } from "@/lib/github/types";

export async function runGithubSync(userId: string, periodDays: number | null = 365) {
  const period = periodDays === null ? "all" : `days:${periodDays}`;
  const connection = await prisma.githubConnection.findUnique({ where: { userId } });
  const account = await prisma.account.findFirst({
    where: { userId, provider: "github" },
  });

  const useMock = process.env.AUTH_DEV_MODE === "true" && !account?.access_token && !connection?.encryptedToken;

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
      snapshot = await liveGithubClient.fetchSnapshot({ periodDays, token: access.token });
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

  let suggestions = 0;
  const notable = snapshot.pullRequests.slice(0, 8);
  for (const pr of notable) {
    const sourceKey = `github:pr:${pr.htmlUrl}`;
    const already = await prisma.inboxItem.findFirst({ where: { userId, sourceKey } });
    if (already) continue;
    const orgLabel = pr.groupKey.startsWith("org:") ? pr.orgLogin : pr.groupKey === "personal" ? "personal repository" : pr.orgLogin;
    await prisma.inboxItem.create({
      data: {
        userId,
        entityType: EntityType.CONTRIBUTION,
        title: pr.title,
        organization: orgLabel,
        date: pr.mergedAt?.slice(0, 10) ?? "",
        description: `Merged pull request in ${pr.repoFullName}.`,
        evidenceUrl: pr.htmlUrl,
        suggestedBullet: `Merged “${pr.title}” in ${pr.repoFullName}.`,
        source: SourceKind.github,
        sourceKey,
        status: ApprovalStatus.pending,
      },
    });
    suggestions += 1;
  }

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
    achievementsSuggested: suggestions,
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


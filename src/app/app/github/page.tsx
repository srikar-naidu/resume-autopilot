import { Github } from "lucide-react";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { orgGroups } from "@/lib/github/sync";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SyncGithubButton } from "@/components/forms/sync-button";
import { formatDate } from "@/lib/utils";
import { signInGithub } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

export default async function GithubPage() {
  const user = await requireUser();
  const [connection, stats, prs, runs, account] = await Promise.all([
    prisma.githubConnection.findUnique({ where: { userId: user.id } }),
    prisma.githubContributionStat.findMany({ where: { userId: user.id } }),
    prisma.mergedPullRequest.findMany({ where: { userId: user.id }, orderBy: { mergedAt: "desc" } }),
    prisma.githubSyncRun.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.account.findFirst({ where: { userId: user.id, provider: "github" } }),
  ]);
  const groups = orgGroups(prs);
  const latest = stats[0];
  const mock = process.env.AUTH_DEV_MODE === "true" && !account;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="animate-fade-up text-2xl font-semibold tracking-tight">GitHub integration</h1>
          <p className="text-sm text-muted">
            Merged pull requests, contribution calendar totals, commits, and repository counts are different metrics.
          </p>
        </div>
        <SyncGithubButton />
      </div>
      {mock ? (
        <div className="rounded-md border border-warning/30 bg-warning/10 p-3 text-sm">
          Development mode — GitHub data is simulated. Connect a GitHub OAuth app for live sync. There is no personal
          access token field.
        </div>
      ) : null}
      {!mock ? (
        <form action={signInGithub}>
          <Button type="submit" variant={account ? "secondary" : "default"}>
            {account ? "Reconnect GitHub" : "Connect GitHub with OAuth"}
          </Button>
        </form>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardTitle>Contribution count</CardTitle>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{latest?.contributionCount ?? "Unavailable"}</p>
        </Card>
        <Card>
          <CardTitle>Merged pull requests</CardTitle>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{latest?.mergedPullRequestCount ?? prs.length}</p>
        </Card>
        <Card>
          <CardTitle>Commit count</CardTitle>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{latest?.commitCount ?? "Omitted"}</p>
        </Card>
        <Card>
          <CardTitle>Repositories</CardTitle>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{latest?.repositoryCount ?? 0}</p>
        </Card>
      </div>
      <Card>
        <CardTitle>Merged PRs by organization</CardTitle>
        <ul className="mt-3 space-y-2 text-sm">
          {groups.map((g) => (
            <li key={g.key} className="flex justify-between">
              <span>{g.label}</span>
              <span className="tabular-nums">{g.count}</span>
            </li>
          ))}
          {!groups.length ? <li className="text-muted">No merged PRs stored yet.</li> : null}
        </ul>
      </Card>
      <Card>
        <CardTitle>Pull requests</CardTitle>
        <ul className="mt-3 space-y-2 text-sm">
          {prs.map((pr) => (
            <li key={pr.id}>
              <a className="text-accent" href={pr.htmlUrl} target="_blank" rel="noreferrer">
                {pr.title}
              </a>
              <span className="text-muted"> · {pr.repoFullName}</span>
            </li>
          ))}
        </ul>
        {!prs.length ? (
          <EmptyState
            className="mt-4"
            icon={Github}
            title="No merged pull requests yet"
            description="Run a sync to import merged pull requests from the connected account."
          />
        ) : null}
      </Card>
      <Card>
        <CardTitle>Sync history</CardTitle>
        <ul className="mt-3 space-y-2 text-sm">
          {runs.map((run) => (
            <li key={run.id} className="flex gap-2">
              <Badge tone={run.status === "succeeded" ? "success" : "warning"}>{run.status}</Badge>
              <span className="text-muted">{formatDate(run.createdAt)}</span>
              <span>{connection?.login}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

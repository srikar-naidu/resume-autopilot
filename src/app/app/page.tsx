import Link from "next/link";
import { ArrowRight, FileText, Github, Inbox, PenLine, Plus } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { SyncAndUpdateButton } from "@/components/forms/sync-button";
import { filterInboxItemsNotAlreadyOnResume } from "@/lib/github/skill-suggestions";
import { UploadReview } from "@/components/forms/upload-review";

function ScoreRing({ score }: { score: number }) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, score));
  return (
    <svg viewBox="0 0 48 48" className="h-11 w-11 -rotate-90" aria-hidden>
      <circle cx="24" cy="24" r={radius} fill="none" stroke="var(--border)" strokeWidth="4" />
      <circle
        cx="24"
        cy="24"
        r={radius}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference - (pct / 100) * circumference}
      />
    </svg>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  footer,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="border-l border-border px-5 first:border-l-0">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
        <Icon className="h-3.5 w-3.5 text-accent" />
        {label}
      </div>
      <p className="mt-3 font-display text-2xl font-medium">{value}</p>
      {footer ? <div className="mt-1.5 text-xs text-muted">{footer}</div> : null}
    </div>
  );
}

const QUICK_ACTIONS: { href: string; label: string; icon: LucideIcon; hint: string }[] = [
  { href: "/app/inbox", label: "Log a win", icon: Plus, hint: "Say it in plain words" },
  { href: "/app/github", label: "Sync GitHub", icon: Github, hint: "Pull merged pull requests" },
  { href: "/app/editor", label: "Tune the page", icon: PenLine, hint: "Rank, merge and exclude" },
];

export default async function DashboardPage() {
  const user = await requireUser();
  const [profile, latest, pendingItems, resumeSkills, connection, lastSync, originals] = await Promise.all([
    prisma.careerProfile.findUnique({ where: { userId: user.id } }),
    prisma.resumeVersion.findFirst({ where: { userId: user.id }, orderBy: { number: "desc" } }),
    prisma.inboxItem.findMany({
      where: { userId: user.id, status: "pending" },
      select: { entityType: true, title: true },
    }),
    prisma.careerEntity.findMany({
      where: { userId: user.id, type: "SKILL", approvalStatus: "approved", includeInResume: true },
      select: { title: true },
    }),
    prisma.githubConnection.findUnique({ where: { userId: user.id } }),
    prisma.githubSyncRun.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    prisma.resumeDocument.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
  ]);
  const inbox = filterInboxItemsNotAlreadyOnResume(
    pendingItems,
    resumeSkills.map((skill) => skill.title),
  ).length;

  if (!originals) {
    return (
      <div className="animate-fade-up mx-auto max-w-2xl space-y-6">
        <div>
          <Badge tone="accent" dot>
            Step 1 of 3
          </Badge>
          <h1 className="mt-4 font-display text-3xl font-medium">Drop in your résumé</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            PDF or DOCX. You approve every extracted field before it joins your career record — nothing lands in
            silently.
          </p>
        </div>
        <div className="glass-strong rounded-3xl p-1.5">
          <div className="rounded-2xl bg-surface/60 p-6">
            <UploadReview />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="animate-fade-up flex flex-wrap items-end justify-between gap-5 border-b border-border pb-7">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">Career workspace</p>
          <h1 className="mt-2 font-display text-4xl font-medium">
            {profile?.fullName ? profile.fullName : "Career record ready"}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {profile?.targetRole ? `Target: ${profile.targetRole}` : "Keep the evidence current. Ship one page."}
          </p>
        </div>
        <SyncAndUpdateButton />
      </div>

      <div className="grid gap-5 border-y border-border py-5 sm:grid-cols-2 lg:grid-cols-4 stagger">
        <Stat
          icon={FileText}
          label="Latest build"
          value={latest ? `v${latest.number}` : "—"}
          footer={latest ? formatDate(latest.createdAt) : "Nothing generated yet"}
        />
        <Link
          href="/app/ats"
          className="group border-l border-border px-5 first:border-l-0"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">ATS score</span>
            <ScoreRing score={latest?.atsScore ?? 0} />
          </div>
          <p className="mt-3 font-display text-2xl font-medium">{latest ? `${latest.atsScore}/100` : "—"}</p>
          <div className="mt-1.5 inline-flex items-center gap-1 text-xs text-accent">
            Review checks
            <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
          </div>
        </Link>
        <Stat
          icon={Github}
          label="GitHub pulse"
          value={<span className="text-lg">{connection?.login || "Not connected"}</span>}
          footer={`Last sync ${formatDate(connection?.lastSyncedAt)}`}
        />
        <Stat
          icon={Inbox}
          label="Review queue"
          value={inbox}
          footer={inbox === 1 ? "win awaiting your call" : "wins awaiting your call"}
        />
      </div>

      {lastSync ? (
        <Card className="animate-fade-up rounded-xl">
          <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <CardTitle>Latest evidence sync</CardTitle>
              <CardDescription>
                {lastSync.truncated
                  ? "The sync hit the result cap — some merged pull requests may not have been imported."
                  : "Merged pull requests were imported and de-duplicated by URL."}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2.5">
              <Badge tone={lastSync.status === "succeeded" ? "success" : "warning"} dot>
                {lastSync.status}
              </Badge>
              <span className="text-xs text-muted">{formatDate(lastSync.createdAt)}</span>
            </div>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">Next actions</h2>
          <div className="mt-4 divide-y divide-border border-y border-border">
            {QUICK_ACTIONS.map(({ href, label, icon: Icon, hint }) => (
              <Link key={href} href={href} className="group flex items-center gap-4 py-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-surface text-accent">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1 text-sm font-semibold tracking-tight group-hover:text-accent">
                    {label}
                    <ArrowRight className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                  </span>
                  <span className="mt-1.5 block text-xs text-muted">{hint}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
        <aside className="rounded-xl border border-accent/25 bg-accent/[0.06] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">Current state</p>
          <p className="mt-3 font-display text-xl">
            {latest ? "A build is ready to review." : "No version built yet."}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            {latest ? "Check ranking, verify evidence, and export only after the document passes." : "Upload a résumé, approve its fields, then generate the first one-page build."}
          </p>
        </aside>
      </div>
    </div>
  );
}

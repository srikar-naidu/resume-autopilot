import Link from "next/link";
import { ArrowRight, FileText, Github, Inbox, PenLine, Plus, Target } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { SyncAndUpdateButton } from "@/components/forms/sync-button";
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
    <Card className="lift overflow-hidden">
      <span className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/50 to-transparent" aria-hidden />
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium uppercase tracking-[0.09em] text-muted">{label}</span>
        <span className="grid h-8 w-8 place-items-center rounded-lg border border-accent/20 bg-accent/10 text-accent">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p>
      {footer ? <div className="mt-1 text-xs text-muted">{footer}</div> : null}
    </Card>
  );
}

const QUICK_ACTIONS: { href: string; label: string; icon: LucideIcon; hint: string }[] = [
  { href: "/app/inbox", label: "Log an achievement", icon: Plus, hint: "Add evidence in plain language" },
  { href: "/app/github", label: "Sync GitHub", icon: Github, hint: "Pull merged pull requests" },
  { href: "/app/editor", label: "Edit resume", icon: PenLine, hint: "Rank, merge and exclude" },
  { href: "/app/jobs", label: "Tailor to a job", icon: Target, hint: "Generate a job-specific version" },
];

export default async function DashboardPage() {
  const user = await requireUser();
  const [profile, latest, inbox, connection, lastSync, originals] = await Promise.all([
    prisma.careerProfile.findUnique({ where: { userId: user.id } }),
    prisma.resumeVersion.findFirst({ where: { userId: user.id }, orderBy: { number: "desc" } }),
    prisma.inboxItem.count({ where: { userId: user.id, status: "pending" } }),
    prisma.githubConnection.findUnique({ where: { userId: user.id } }),
    prisma.githubSyncRun.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    prisma.resumeDocument.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
  ]);

  if (!originals) {
    return (
      <div className="animate-fade-up mx-auto max-w-2xl space-y-5">
        <div>
          <Badge tone="accent" dot>
            Step 1 of 3
          </Badge>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">Upload your resume</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            PDF or DOCX. You will review every extracted field before it becomes part of your career record — nothing is
            committed blindly.
          </p>
        </div>
        <div className="glass-strong rounded-2xl p-1">
          <div className="rounded-xl bg-surface/60 p-5">
            <UploadReview />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="animate-fade-up flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Dashboard</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            {profile?.fullName ? profile.fullName : "Career record ready"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {profile?.targetRole ? `Targeting ${profile.targetRole}` : "Keep the record current, then export one page."}
          </p>
        </div>
        <SyncAndUpdateButton />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 stagger">
        <Stat
          icon={FileText}
          label="Resume version"
          value={latest ? `v${latest.number}` : "—"}
          footer={latest ? formatDate(latest.createdAt) : "Not generated yet"}
        />
        <Link
          href="/app/ats"
          className="lift group relative overflow-hidden rounded-2xl border border-border bg-surface/70 p-5 shadow-[var(--shadow-soft)] backdrop-blur-xl"
        >
          <span className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/50 to-transparent" aria-hidden />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.09em] text-muted">ATS quality</span>
            <ScoreRing score={latest?.atsScore ?? 0} />
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight">{latest ? `${latest.atsScore}/100` : "—"}</p>
          <div className="mt-1 inline-flex items-center gap-1 text-xs text-accent">
            View checks
            <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
          </div>
        </Link>
        <Stat
          icon={Github}
          label="GitHub sync"
          value={<span className="text-lg">{connection?.login || "Not connected"}</span>}
          footer={`Last sync ${formatDate(connection?.lastSyncedAt)}`}
        />
        <Stat
          icon={Inbox}
          label="Inbox"
          value={inbox}
          footer={inbox === 1 ? "item awaiting approval" : "items awaiting approval"}
        />
      </div>

      {lastSync ? (
        <Card className="animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Latest sync</CardTitle>
            <div className="flex items-center gap-2">
              <Badge tone={lastSync.status === "succeeded" ? "success" : "warning"} dot>
                {lastSync.status}
              </Badge>
              <span className="text-xs text-muted">{formatDate(lastSync.createdAt)}</span>
            </div>
          </div>
          <CardDescription>
            {lastSync.truncated
              ? "The sync hit the result cap — some merged pull requests may not have been imported."
              : "Merged pull requests were imported and de-duplicated by URL."}
          </CardDescription>
        </Card>
      ) : null}

      <div>
        <h2 className="text-sm font-semibold tracking-tight">Quick actions</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 stagger">
          {QUICK_ACTIONS.map(({ href, label, icon: Icon, hint }) => (
            <Link key={href} href={href} className="lift glass group flex flex-col gap-3 rounded-2xl p-4">
              <span className="grid h-8 w-8 place-items-center rounded-lg border border-accent/20 bg-accent/10 text-accent">
                <Icon className="h-4 w-4" />
              </span>
              <span>
                <span className="flex items-center gap-1 text-sm font-semibold tracking-tight">
                  {label}
                  <ArrowRight className="h-3.5 w-3.5 -translate-x-1 text-accent opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
                </span>
                <span className="mt-1 block text-xs text-muted">{hint}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

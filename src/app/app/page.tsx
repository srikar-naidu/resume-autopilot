import Link from "next/link";
import { ArrowRight, FileText, Github, Inbox, PenLine, Plus } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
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
    <svg viewBox="0 0 48 48" className="h-10 w-10 -rotate-90" aria-hidden>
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
    <div className="dashboard-stat">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-muted">{label}</span>
        <Icon className="h-4 w-4 text-muted" aria-hidden="true" />
      </div>
      <p className="dashboard-stat-value">{value}</p>
      {footer ? <div className="mt-1 text-xs leading-5 text-muted">{footer}</div> : null}
    </div>
  );
}

const QUICK_ACTIONS: { href: string; label: string; icon: LucideIcon; hint: string }[] = [
  { href: "/app/inbox", label: "Log a win", icon: Plus, hint: "Add experience in your own words" },
  { href: "/app/github", label: "Sync GitHub", icon: Github, hint: "Review merged pull requests" },
  { href: "/app/editor", label: "Edit résumé", icon: PenLine, hint: "Choose what appears on the page" },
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
      <div className="dashboard-page mx-auto max-w-3xl space-y-8">
        <header className="max-w-2xl">
          <p className="text-sm font-medium text-accent">Your workspace</p>
          <h1 className="mt-3 font-sans text-3xl font-semibold tracking-tight sm:text-4xl">
            Start with the résumé you have.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
            Upload a PDF or DOCX. Review the details before they become part of your career record.
          </p>
        </header>
        <div className="dashboard-upload">
          <UploadReview />
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-6">
        <div>
          <p className="text-sm font-medium text-muted">Your workspace</p>
          <h1 className="mt-2 font-sans text-3xl font-semibold tracking-tight sm:text-4xl">
            {profile?.fullName ? profile.fullName : "Career record ready"}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {profile?.targetRole
              ? `Working toward ${profile.targetRole}`
              : "Keep your experience accurate and your résumé current."}
          </p>
        </div>
        <SyncAndUpdateButton />
      </header>

      <section aria-label="Career overview" className="dashboard-stats">
        <Stat
          icon={FileText}
          label="Latest build"
          value={latest ? `v${latest.number}` : "None"}
          footer={latest ? `Created ${formatDate(latest.createdAt)}` : "Create your first résumé version"}
        />
        <Link href="/app/ats" className="dashboard-stat dashboard-stat-link group">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-muted">ATS score</span>
            {latest ? <ScoreRing score={latest.atsScore} /> : null}
          </div>
          <p className="dashboard-stat-value">{latest ? `${latest.atsScore}/100` : "Not scored"}</p>
          <div className="mt-1 inline-flex items-center gap-1 text-xs text-muted">
            {latest ? "Review checks" : "Build a version to check"}
            <ArrowRight className="h-3 w-3 transition-transform duration-150 ease-out group-hover:translate-x-0.5" />
          </div>
        </Link>
        <Stat
          icon={Github}
          label="GitHub"
          value={<span className="text-xl">{connection?.login || "Not connected"}</span>}
          footer={
            connection?.lastSyncedAt
              ? `Synced ${formatDate(connection.lastSyncedAt)}`
              : "Connect to review your work"
          }
        />
        <Stat
          icon={Inbox}
          label="Inbox"
          value={inbox}
          footer={inbox === 1 ? "item to review" : "items to review"}
        />
      </section>

      {lastSync ? (
        <section className="dashboard-sync-status">
          <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <h2 className="text-sm font-semibold">Latest GitHub sync</h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                {lastSync.truncated
                  ? "The sync reached its result limit. Some merged pull requests may not have been imported."
                  : "Merged pull requests were imported and checked for duplicates."}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <Badge tone={lastSync.status === "succeeded" ? "success" : "warning"} dot>
                {lastSync.status}
              </Badge>
              <span className="text-xs text-muted">{formatDate(lastSync.createdAt)}</span>
            </div>
          </div>
        </section>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section aria-labelledby="dashboard-actions-heading">
          <h2 id="dashboard-actions-heading" className="text-base font-semibold tracking-tight">
            Pick up where you left off
          </h2>
          <div className="mt-3 divide-y divide-border border-y border-border">
            {QUICK_ACTIONS.map(({ href, label, icon: Icon, hint }) => (
              <Link key={href} href={href} className="dashboard-action group">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-border bg-surface text-muted transition-colors duration-150 ease-out group-hover:border-accent/40 group-hover:text-accent">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1 text-sm font-semibold tracking-tight">
                    {label}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-0.5" />
                  </span>
                  <span className="mt-1.5 block text-xs text-muted">{hint}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
        <aside className="dashboard-next">
          <p className="text-xs font-medium text-muted">Next up</p>
          <p className="mt-3 text-lg font-semibold tracking-tight">
            {latest ? "Review your latest version." : "Build your first version."}
          </p>
          <p className="mt-2 text-sm leading-6 text-muted">
            {latest
              ? "Check the content and layout in Preview before exporting."
              : "Start with the résumé you uploaded, then choose which details to include."}
          </p>
          <Link href={latest ? "/app/preview" : "/app/editor"} className="dashboard-next-link">
            {latest ? "Open preview" : "Open résumé editor"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </aside>
      </div>
    </div>
  );
}

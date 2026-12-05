import Link from "next/link";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { SyncAndUpdateButton } from "@/components/forms/sync-button";
import { UploadReview } from "@/components/forms/upload-review";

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
      <div className="space-y-4">
        <h1 className="text-xl font-semibold tracking-tight">Upload your resume</h1>
        <p className="text-sm text-muted">
          PDF or DOCX. You will review every extracted field before it becomes your career record.
        </p>
        <UploadReview />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted">{profile?.fullName || "Career record ready"}</p>
        </div>
        <SyncAndUpdateButton />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardTitle>Resume version</CardTitle>
          <p className="mt-2 text-2xl font-semibold">{latest ? `v${latest.number}` : "—"}</p>
          <p className="text-xs text-muted">{latest ? formatDate(latest.createdAt) : "Not generated yet"}</p>
        </Card>
        <Card>
          <CardTitle>ATS quality</CardTitle>
          <p className="mt-2 text-2xl font-semibold">{latest ? `${latest.atsScore}/100` : "—"}</p>
          <Link href="/app/ats" className="text-xs text-accent">
            View checks
          </Link>
        </Card>
        <Card>
          <CardTitle>GitHub sync</CardTitle>
          <p className="mt-2 text-sm">{connection?.login || "Not connected"}</p>
          <p className="text-xs text-muted">Last sync {formatDate(connection?.lastSyncedAt)}</p>
        </Card>
        <Card>
          <CardTitle>Inbox</CardTitle>
          <p className="mt-2 text-2xl font-semibold">{inbox}</p>
          <p className="text-xs text-muted">awaiting approval</p>
        </Card>
      </div>
      {lastSync ? (
        <Card>
          <CardTitle>Latest sync</CardTitle>
          <div className="mt-2 flex items-center gap-2">
            <Badge tone={lastSync.status === "succeeded" ? "success" : "warning"}>{lastSync.status}</Badge>
            <span className="text-xs text-muted">{formatDate(lastSync.createdAt)}</span>
          </div>
        </Card>
      ) : null}
    </div>
  );
}

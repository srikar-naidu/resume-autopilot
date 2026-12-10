import { History } from "lucide-react";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDate } from "@/lib/utils";

type Snapshot = {
  droppedIds?: string[];
  entityIds?: string[];
  ats?: { score: number };
  limitations?: string[];
};

export default async function HistoryPage() {
  const user = await requireUser();
  const versions = await prisma.resumeVersion.findMany({
    where: { userId: user.id },
    orderBy: { number: "desc" },
  });

  return (
    <div className="space-y-8">
      <h1 className="animate-fade-up text-2xl font-semibold tracking-tight">Version archive</h1>
      <p className="text-sm text-muted">Every generated PDF is kept — previous versions are never overwritten.</p>
      {versions.map((version, index) => {
        const snap = version.snapshot as Snapshot;
        const prev = versions[index + 1];
        const prevSnap = (prev?.snapshot ?? {}) as Snapshot;
        const added = (snap.entityIds ?? []).filter((id) => !(prevSnap.entityIds ?? []).includes(id)).length;
        const removed = (snap.droppedIds ?? []).length;
        const atsDelta = prev ? version.atsScore - prev.atsScore : 0;
        return (
          <Card key={version.id}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>
                  Version {version.number}{" "}
                  <Badge tone={version.kind === "JOB" ? "info" : "default"}>{version.kind}</Badge>
                </CardTitle>
                <p className="mt-1 text-xs text-muted">{formatDate(version.createdAt)}</p>
              </div>
              <a className="text-sm text-accent" href={`/api/resume/file/${version.id}`}>
                Download PDF
              </a>
            </div>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
              <li>Included entities: {(snap.entityIds ?? []).length}</li>
              <li>Held out for one-page fit: {removed}</li>
              <li>Newly included vs previous snapshot: {added}</li>
              <li>
                ATS {version.atsScore}
                {prev ? ` (${atsDelta >= 0 ? "+" : ""}${atsDelta} vs v${prev.number})` : ""}
              </li>
            </ul>
          </Card>
        );
      })}
      {!versions.length ? (
        <EmptyState
          icon={History}
          title="No versions yet"
          description="Every generated PDF is kept here so you can compare changes over time."
        />
      ) : null}
    </div>
  );
}

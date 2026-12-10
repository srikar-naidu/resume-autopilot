import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Layers } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { EntityDelete, EntityToggle } from "@/components/forms/entity-toggle";
import { ProfileForm } from "@/components/forms/profile-form";
import { ManualEntityForm } from "@/components/forms/inbox-form";

export default async function CareerPage() {
  const user = await requireUser();
  const [profile, entities] = await Promise.all([
    prisma.careerProfile.findUnique({ where: { userId: user.id } }),
    prisma.careerEntity.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } }),
  ]);

  return (
    <div className="space-y-8">
      <h1 className="animate-fade-up text-2xl font-semibold tracking-tight">Career record</h1>
      <Card>
        <CardTitle>The fixed facts</CardTitle>
        <p className="mt-1 text-sm text-muted">These fields never change unless you edit them here.</p>
        {profile ? <div className="mt-4"><ProfileForm profile={profile} /></div> : <p className="mt-3 text-sm text-muted">Upload a résumé first.</p>}
      </Card>
      <Card>
        <CardTitle>Add by hand</CardTitle>
        <div className="mt-4">
          <ManualEntityForm />
        </div>
      </Card>
      <div className="space-y-5">
        {entities.length ? (
          entities.map((entity) => (
            <Card key={entity.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <Badge>{entity.type}</Badge>
                    <Badge tone={entity.verificationStatus === "verified" ? "success" : "default"}>
                      {entity.verificationStatus}
                    </Badge>
                    <Badge>{entity.source}</Badge>
                  </div>
                  <p className="mt-2 text-sm font-semibold">{entity.title}</p>
                  <p className="text-sm text-muted">{entity.description}</p>
                  {entity.evidenceUrl ? (
                    <a className="text-xs text-accent" href={entity.evidenceUrl} target="_blank" rel="noreferrer">
                      Evidence
                    </a>
                  ) : null}
                </div>
                <div className="flex gap-2">
                  <EntityToggle id={entity.id} includeInResume={entity.includeInResume} />
                  <EntityDelete id={entity.id} />
                </div>
              </div>
            </Card>
          ))
        ) : (
          <EmptyState
            icon={Layers}
            title="No career entries yet"
            description="Upload a résumé or add a win by hand above. Every entry stays under your control."
          />
        )}
      </div>
    </div>
  );
}

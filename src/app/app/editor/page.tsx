import { PenLine } from "lucide-react";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Card, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { EntityToggle } from "@/components/forms/entity-toggle";
import { ManualEntryForm } from "@/components/forms/manual-entry-form";
import { GenerateButton } from "@/components/forms/sync-button";
import { templateProfileSchema } from "@/lib/template/schema";

export default async function EditorPage() {
  const user = await requireUser();
  const [entities, templateRow] = await Promise.all([
    prisma.careerEntity.findMany({ where: { userId: user.id, approvalStatus: "approved" }, orderBy: { type: "asc" } }),
    prisma.templateProfile.findUnique({ where: { userId: user.id } }),
  ]);
  const template = templateRow ? templateProfileSchema.safeParse(templateRow.payload) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="animate-fade-up text-2xl font-semibold tracking-tight">Resume editor</h1>
          <p className="text-sm text-muted">Choose what is included. Layout comes from your stored template profile.</p>
        </div>
        <GenerateButton />
      </div>
      {template?.success ? (
        <Card>
          <CardTitle>Template profile</CardTitle>
          <p className="mt-2 text-sm text-muted">
            {template.data.fonts.primary} · {template.data.type.bodySize}pt body · margins {template.data.page.margin.top}/
            {template.data.page.margin.right}/{template.data.page.margin.bottom}/{template.data.page.margin.left} pt ·{" "}
            {template.data.layout.columns} column
          </p>
          {template.data.limitations.length ? (
            <p className="mt-2 text-sm text-warning">Limitations: {template.data.limitations.join(", ")}</p>
          ) : null}
        </Card>
      ) : null}
      <Card>
        <CardTitle>Add by hand</CardTitle>
        <p className="mt-1 text-sm text-muted">
          Type anything you learned or did — it is appended onto the matching section of your resume
          (for example, a skill joins your Skills line) without changing your layout.
        </p>
        <div className="mt-4">
          <ManualEntryForm />
        </div>
      </Card>
      <div className="space-y-2">
        {entities.map((entity) => (
          <Card key={entity.id} className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">{entity.title}</p>
              <p className="text-xs text-muted">
                {entity.type}
                {entity.source === "manual" ? " · added by you" : ""}
              </p>
            </div>
            <EntityToggle id={entity.id} includeInResume={entity.includeInResume} />
          </Card>
        ))}
        {!entities.length ? (
          <EmptyState
            icon={PenLine}
            title="Nothing approved to include"
            description="Approve entries in your career record or inbox, then choose which ones belong on the page."
          />
        ) : null}
      </div>
    </div>
  );
}

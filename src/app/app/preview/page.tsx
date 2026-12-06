import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Card, CardTitle } from "@/components/ui/card";
import { GenerateButton } from "@/components/forms/sync-button";

export default async function PreviewPage() {
  const user = await requireUser();
  const [latest, original] = await Promise.all([
    prisma.resumeVersion.findFirst({ where: { userId: user.id }, orderBy: { number: "desc" } }),
    prisma.resumeDocument.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="animate-fade-up text-2xl font-semibold tracking-tight">Resume preview</h1>
          <p className="text-sm text-muted">This is the generated PDF, not a separate HTML mock.</p>
        </div>
        <GenerateButton />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Original upload</CardTitle>
          {original ? (
            <iframe title="Original resume" className="mt-3 h-[720px] w-full rounded-md border border-border bg-white" src={`/api/resume/file/${original.id}`} />
          ) : (
            <p className="mt-3 text-sm text-muted">No original file.</p>
          )}
        </Card>
        <Card>
          <CardTitle>Current generated {latest ? `v${latest.number}` : ""}</CardTitle>
          {latest ? (
            <iframe title="Generated resume" className="mt-3 h-[720px] w-full rounded-md border border-border bg-white" src={`/api/resume/file/${latest.id}`} />
          ) : (
            <p className="mt-3 text-sm text-muted">Generate a version to preview the PDF.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

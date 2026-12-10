import { FileText } from "lucide-react";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { userFileSize } from "@/lib/storage";
import { Card, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { GenerateButton } from "@/components/forms/sync-button";

export default async function PreviewPage() {
  const user = await requireUser();
  const [latest, original] = await Promise.all([
    prisma.resumeVersion.findFirst({ where: { userId: user.id }, orderBy: { number: "desc" } }),
    prisma.resumeDocument.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
  ]);
  const originalAvailable = original ? (await userFileSize(original.storagePath, user.id)) > 0 : false;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <h1 className="animate-fade-up text-2xl font-semibold tracking-tight">Preview, pixel-true</h1>
          <p className="text-sm text-muted">The real generated PDF — not an HTML mock-up.</p>
        </div>
        <GenerateButton />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle>Your original</CardTitle>
          {original && originalAvailable ? (
            <iframe title="Original resume" className="mt-4 h-[720px] w-full rounded-2xl border border-border bg-white" src={`/api/resume/file/${original.id}`} />
          ) : (
            <EmptyState
              className="mt-4"
              icon={FileText}
              title={original ? "Original file is empty" : "No original file"}
              description={
                original
                  ? "The stored copy of your upload is empty, so it can't be previewed. Re-upload your résumé from Settings → Replace original résumé."
                  : "Upload a résumé to keep its original layout available for reference."
              }
            />
          )}
        </Card>
        <Card>
          <CardTitle>Latest generated {latest ? `v${latest.number}` : ""}</CardTitle>
          {latest ? (
            <iframe title="Generated resume" className="mt-4 h-[720px] w-full rounded-2xl border border-border bg-white" src={`/api/resume/file/${latest.id}`} />
          ) : (
            <EmptyState
              className="mt-4"
              icon={FileText}
              title="Not generated yet"
              description="Generate a version to preview the exact PDF that will be downloaded."
            />
          )}
        </Card>
      </div>
    </div>
  );
}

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
          {original && originalAvailable ? (
            <iframe title="Original resume" className="mt-3 h-[720px] w-full rounded-md border border-border bg-white" src={`/api/resume/file/${original.id}`} />
          ) : (
            <EmptyState
              className="mt-3"
              icon={FileText}
              title={original ? "Original file is empty" : "No original file"}
              description={
                original
                  ? "The stored copy of your upload is empty, so it can't be previewed. Re-upload your resume from Settings → Replace original resume."
                  : "Upload a resume to keep its original layout available for reference."
              }
            />
          )}
        </Card>
        <Card>
          <CardTitle>Current generated {latest ? `v${latest.number}` : ""}</CardTitle>
          {latest ? (
            <iframe title="Generated resume" className="mt-3 h-[720px] w-full rounded-md border border-border bg-white" src={`/api/resume/file/${latest.id}`} />
          ) : (
            <EmptyState
              className="mt-3"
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

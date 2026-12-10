import { ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { GenerateButton } from "@/components/forms/sync-button";

type Snapshot = {
  ats?: {
    score: number;
    checks: { id: string; outcome: string; detail: string; improve: string }[];
  };
};

export default async function AtsPage() {
  const user = await requireUser();
  const latest = await prisma.resumeVersion.findFirst({
    where: { userId: user.id },
    orderBy: { number: "desc" },
  });
  const snapshot = (latest?.snapshot ?? {}) as Snapshot;
  const checks = snapshot.ats?.checks ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <h1 className="animate-fade-up text-2xl font-semibold tracking-tight">ATS scorecard</h1>
          <p className="text-sm text-muted">
            Internal, measurable checks — not a prediction of Workday, Greenhouse, or any vendor&apos;s score.
          </p>
        </div>
        <GenerateButton />
      </div>
      <Card className="overflow-hidden">
        <span
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/50 to-transparent"
          aria-hidden
        />
        <CardTitle>Your score</CardTitle>
        <p className="mt-2 text-3xl font-semibold tabular-nums">{latest ? `${latest.atsScore}/100` : "—"}</p>
      </Card>
      <div className="space-y-5">
        {checks.map((check) => (
          <Card key={check.id}>
            <div className="flex items-center gap-2">
              <Badge tone={check.outcome === "pass" ? "success" : check.outcome === "partial" ? "warning" : "danger"}>
                {check.outcome}
              </Badge>
              <p className="text-sm font-semibold">{check.id}</p>
            </div>
            <p className="mt-2 text-sm">{check.detail}</p>
            <p className="mt-1 text-sm text-muted">How to improve: {check.improve}</p>
          </Card>
        ))}
        {!checks.length ? (
          <EmptyState
            icon={ShieldCheck}
            title="No scorecard yet"
            description="Generate a résumé version to score it against our internal, measurable checks."
          />
        ) : null}
      </div>
    </div>
  );
}

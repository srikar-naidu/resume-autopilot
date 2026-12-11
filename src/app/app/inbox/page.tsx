import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Inbox } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { InboxActions, InboxComposer } from "@/components/forms/inbox-form";

export default async function InboxPage() {
  const user = await requireUser();
  const items = await prisma.inboxItem.findMany({
    where: { userId: user.id, status: { in: ["pending", "deferred"] } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-8">
      <h1 className="animate-fade-up text-2xl font-semibold tracking-tight">Achievements inbox</h1>
      <Card>
        <CardTitle>Say it naturally</CardTitle>
        <p className="mt-1 text-sm text-muted">
          GitHub may spot languages in new public projects. Those are questions for you to review—not claims added to your résumé.
        </p>
        <div className="mt-4">
          <InboxComposer />
        </div>
      </Card>
      {items.map((item) => {
        const githubSkillSuggestion = item.source === "github" && item.entityType === "SKILL";
        return (
          <Card key={item.id}>
            <div className="flex flex-wrap gap-2">
              {githubSkillSuggestion ? <Badge tone="accent">GitHub skill check</Badge> : null}
              <Badge>{item.entityType}</Badge>
              <Badge>{item.source}</Badge>
              <Badge tone={item.status === "deferred" ? "warning" : "default"}>{item.status}</Badge>
            </div>
            <p className="mt-2 text-sm font-semibold">{item.title}</p>
            <p className="text-sm text-muted">{item.description}</p>
            {githubSkillSuggestion ? (
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Language detection cannot tell who wrote the code. AI-generated or copied code can appear in these
                stats; add this only if you personally worked with the language.
              </p>
            ) : null}
            {githubSkillSuggestion && item.evidenceUrl ? (
              <a
                className="mt-2 inline-block text-xs font-medium text-accent hover:underline"
                href={item.evidenceUrl}
                target="_blank"
                rel="noreferrer"
              >
                View repository evidence
              </a>
            ) : null}
            {item.suggestedBullet ? <p className="mt-2 text-sm">Suggested bullet: {item.suggestedBullet}</p> : null}
            {item.technologies.length ? (
              <p className="mt-1 text-xs text-muted">Tech: {item.technologies.join(", ")}</p>
            ) : null}
            <div className="mt-3">
              <InboxActions id={item.id} githubSkillSuggestion={githubSkillSuggestion} />
            </div>
          </Card>
        );
      })}
      {!items.length ? (
        <EmptyState
          icon={Inbox}
          title="Inbox is clear"
          description="Nothing is waiting for approval. New achievements land here before they touch your resume."
        />
      ) : null}
    </div>
  );
}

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
          Skills mentioned in a project are suggested separately. They are never auto-claimed as mastery.
        </p>
        <div className="mt-4">
          <InboxComposer />
        </div>
      </Card>
      {items.map((item) => (
        <Card key={item.id}>
          <div className="flex flex-wrap gap-2">
            <Badge>{item.entityType}</Badge>
            <Badge>{item.source}</Badge>
            <Badge tone={item.status === "deferred" ? "warning" : "default"}>{item.status}</Badge>
          </div>
          <p className="mt-2 text-sm font-semibold">{item.title}</p>
          <p className="text-sm text-muted">{item.description}</p>
          {item.suggestedBullet ? <p className="mt-2 text-sm">Suggested bullet: {item.suggestedBullet}</p> : null}
          {item.technologies.length ? <p className="mt-1 text-xs text-muted">Tech: {item.technologies.join(", ")}</p> : null}
          <div className="mt-3">
            <InboxActions id={item.id} />
          </div>
        </Card>
      ))}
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

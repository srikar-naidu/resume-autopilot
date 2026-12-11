import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Inbox } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { InboxActions } from "@/components/forms/inbox-form";
import {
  filterInboxItemsNotAlreadyOnResume,
  getGithubSkillCategory,
} from "@/lib/github/skill-suggestions";

type RepositoryEvidence = { repoFullName: string; htmlUrl: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getRepositoryEvidence(payload: unknown): RepositoryEvidence[] {
  if (!isRecord(payload) || !Array.isArray(payload.repositories)) return [];
  return payload.repositories.flatMap((repository): RepositoryEvidence[] => {
    if (!isRecord(repository)) return [];
    if (typeof repository.repoFullName !== "string" || typeof repository.htmlUrl !== "string") return [];
    return [{ repoFullName: repository.repoFullName, htmlUrl: repository.htmlUrl }];
  });
}

export default async function InboxPage() {
  const user = await requireUser();
  const [items, resumeSkills] = await Promise.all([
    prisma.inboxItem.findMany({
      where: { userId: user.id, status: { in: ["pending", "deferred"] } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.careerEntity.findMany({
      where: { userId: user.id, type: "SKILL", approvalStatus: "approved", includeInResume: true },
      select: { title: true },
    }),
  ]);
  const visibleItems = filterInboxItemsNotAlreadyOnResume(items, resumeSkills.map((skill) => skill.title));

  return (
    <div className="space-y-8">
      <h1 className="animate-fade-up text-2xl font-semibold tracking-tight">Achievements inbox</h1>
      {visibleItems.map((item) => {
        const githubSkillSuggestion = item.source === "github" && item.entityType === "SKILL";
        const skillSuggestion = item.entityType === "SKILL";
        const skillCategory = skillSuggestion ? getGithubSkillCategory(item.payload, item.title) : null;
        const repositoryEvidence = githubSkillSuggestion ? getRepositoryEvidence(item.payload) : [];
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
            {skillCategory ? (
              <p className="mt-2 text-sm">
                Will be added under <span className="font-semibold">{skillCategory}</span> in your résumé&apos;s Skills section.
              </p>
            ) : null}
            {githubSkillSuggestion ? (
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Language and topic signals cannot prove who wrote the code or whether you used the skill yourself. AI-generated
                or copied code can appear in repositories, and topics may describe the project rather than a skill; add this
                only if you personally worked with the skill.
              </p>
            ) : null}
            {githubSkillSuggestion && repositoryEvidence.length ? (
              <details className="mt-2 text-xs text-muted">
                <summary className="cursor-pointer font-medium text-accent">
                  Detected in {repositoryEvidence.length} {repositoryEvidence.length === 1 ? "repository" : "repositories"}
                </summary>
                <ul className="mt-2 space-y-1.5 pl-4">
                  {repositoryEvidence.map((repository) => (
                    <li key={repository.repoFullName}>
                      <a className="hover:underline" href={repository.htmlUrl} target="_blank" rel="noreferrer">
                        {repository.repoFullName}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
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
      {!visibleItems.length ? (
        <EmptyState
          icon={Inbox}
          title="Inbox is clear"
          description="Nothing is waiting for approval. New achievements land here before they touch your resume."
        />
      ) : null}
    </div>
  );
}

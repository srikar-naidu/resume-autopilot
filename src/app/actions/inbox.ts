"use server";

import { revalidatePath } from "next/cache";
import { ApprovalStatus, EntityType, SourceKind } from "@prisma/client";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { getGithubSkillCategory } from "@/lib/github/skill-suggestions";
import { generateResumeVersion } from "@/lib/engine/generate";

export async function resolveInboxAction(
  id: string,
  status: "approved" | "rejected" | "deferred",
  edits?: { title?: string; description?: string; suggestedBullet?: string },
) {
  const user = await requireUser();
  const item = await prisma.inboxItem.findFirst({ where: { id, userId: user.id } });
  if (!item) throw new Error("Inbox item not found.");
  const githubSkillSuggestion = item.source === SourceKind.github && item.entityType === EntityType.SKILL;
  let createdEntityId: string | undefined;

  if (status === "approved") {
    const skillSuggestion = item.entityType === EntityType.SKILL;
    const careerEntity = await prisma.careerEntity.create({
      data: {
        userId: user.id,
        type: item.entityType,
        title: edits?.title ?? item.title,
        description: edits?.suggestedBullet || edits?.description || item.description,
        organization: item.organization,
        evidenceUrl: item.evidenceUrl,
        endDate: item.date,
        source: item.source,
        sourceKey: item.sourceKey,
        approvalStatus: ApprovalStatus.approved,
        verificationStatus: skillSuggestion ? "unverified" : item.evidenceUrl ? "verified" : "unverified",
        includeInResume: true,
        metadata: githubSkillSuggestion
          ? { skillCategory: getGithubSkillCategory(item.payload, item.title) }
          : undefined,
      },
    });
    createdEntityId = careerEntity.id;
    if (item.technologies.length && item.entityType !== EntityType.SKILL) {
      for (const tech of item.technologies) {
        const sourceKey = `skill-suggest:${tech.toLowerCase()}`;
        const exists = await prisma.inboxItem.findFirst({ where: { userId: user.id, sourceKey } });
        if (exists) continue;
        await prisma.inboxItem.create({
          data: {
            userId: user.id,
            entityType: EntityType.SKILL,
            title: tech,
            description: `Suggested because it appears in “${item.title}”. Not claimed as mastery until you approve.`,
            source: SourceKind.ai_suggestion,
            sourceKey,
            status: ApprovalStatus.pending,
            suggestedBullet: tech,
          },
        });
      }
    }
  }

  await prisma.inboxItem.update({
    where: { id },
    data: { status: status as ApprovalStatus, title: edits?.title ?? item.title, description: edits?.description ?? item.description, suggestedBullet: edits?.suggestedBullet ?? item.suggestedBullet },
  });

  if (status === "approved" && githubSkillSuggestion) {
    try {
      await generateResumeVersion({
        userId: user.id,
        overlayOnly: true,
        overlayExpectedText: item.title,
      });
    } catch (error) {
      if (createdEntityId) {
        await prisma.$transaction([
          prisma.careerEntity.delete({ where: { id: createdEntityId } }),
          prisma.inboxItem.update({ where: { id }, data: { status: item.status } }),
        ]);
      }
      throw new Error(
        error instanceof Error ? `Could not apply the skill overlay: ${error.message}` : "Could not apply the skill overlay.",
      );
    }
  }

  revalidatePath("/app");
  revalidatePath("/app/inbox");
  if (status === "approved" && githubSkillSuggestion) return { redirectTo: "/app/preview" };
}

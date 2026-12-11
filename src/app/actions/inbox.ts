"use server";

import { revalidatePath } from "next/cache";
import { ApprovalStatus, EntityType, SourceKind } from "@prisma/client";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { extractAchievementFromText } from "@/lib/ai/provider";

export async function submitInboxTextAction(text: string) {
  const user = await requireUser();
  const extracted = await extractAchievementFromText(text);
  const item = await prisma.inboxItem.create({
    data: {
      userId: user.id,
      entityType: extracted.entityType as EntityType,
      title: extracted.title,
      organization: extracted.organization,
      date: extracted.date,
      description: extracted.description,
      technologies: extracted.technologies,
      evidenceUrl: extracted.evidenceUrl,
      suggestedBullet: extracted.suggestedBullet,
      source: SourceKind.ai_suggestion,
      status: ApprovalStatus.pending,
      payload: extracted,
    },
  });
  revalidatePath("/app/inbox");
  return item.id;
}

export async function resolveInboxAction(
  id: string,
  status: "approved" | "rejected" | "deferred",
  edits?: { title?: string; description?: string; suggestedBullet?: string },
) {
  const user = await requireUser();
  const item = await prisma.inboxItem.findFirst({ where: { id, userId: user.id } });
  if (!item) throw new Error("Inbox item not found.");

  if (status === "approved") {
    const skillSuggestion = item.entityType === EntityType.SKILL;
    await prisma.careerEntity.create({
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
      },
    });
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
  revalidatePath("/app");
  revalidatePath("/app/inbox");
}

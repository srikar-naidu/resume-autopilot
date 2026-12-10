"use server";

import { revalidatePath } from "next/cache";
import { ApprovalStatus, EntityType, SourceKind } from "@prisma/client";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { assertExplicitProfileEdit, isFixedKey, type FixedKey } from "@/lib/career/guards";

export async function updateProfileAction(fields: Partial<Record<FixedKey, string>> & { targetRole?: string }) {
  const user = await requireUser();
  assertExplicitProfileEdit("profile-form");
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(fields)) {
    if (k === "targetRole" || isFixedKey(k)) data[k] = v ?? "";
  }
  await prisma.careerProfile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...data },
    update: data,
  });
  revalidatePath("/app");
}

export async function updateEntityAction(id: string, patch: {
  title?: string;
  description?: string;
  organization?: string;
  includeInResume?: boolean;
  priority?: number;
  evidenceUrl?: string;
  approvalStatus?: ApprovalStatus;
}) {
  const user = await requireUser();
  const existing = await prisma.careerEntity.findFirst({ where: { id, userId: user.id } });
  if (!existing) throw new Error("Entity not found.");
  if (existing.type === EntityType.PROFILE_FIELD) {
    throw new Error("Fixed profile fields can only change through Settings.");
  }
  await prisma.careerEntity.update({
    where: { id },
    data: patch,
  });
  revalidatePath("/app");
}

export async function deleteEntityAction(id: string) {
  const user = await requireUser();
  await prisma.careerEntity.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/app");
}

export async function createManualEntityAction(input: {
  type: EntityType;
  title: string;
  description: string;
  organization?: string;
  evidenceUrl?: string;
  startDate?: string;
  endDate?: string;
}) {
  const user = await requireUser();
  await prisma.careerEntity.create({
    data: {
      userId: user.id,
      type: input.type,
      title: input.title,
      description: input.description,
      organization: input.organization ?? "",
      evidenceUrl: input.evidenceUrl ?? "",
      startDate: input.startDate ?? "",
      endDate: input.endDate ?? "",
      source: SourceKind.manual,
      approvalStatus: ApprovalStatus.approved,
      includeInResume: true,
    },
  });
  revalidatePath("/app");
  revalidatePath("/app/editor");
}

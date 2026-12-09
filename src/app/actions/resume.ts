"use server";

import { revalidatePath } from "next/cache";
import { ApprovalStatus, EntityType, Prisma, SourceKind } from "@prisma/client";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { detectResumeKind } from "@/lib/files/validate";
import { parsePdfResume } from "@/lib/parse/pdf";
import { parseDocxResume } from "@/lib/parse/docx";
import { saveUserFile } from "@/lib/storage";
import { generateResumeVersion } from "@/lib/engine/generate";
import type { ParseResult } from "@/lib/parse/text-extract";
import type { TemplateProfilePayload } from "@/lib/template/schema";

export type ExtractionState = {
  documentId: string;
  parsed: ParseResult;
  limitations: string[];
};

export async function uploadResumeAction(formData: FormData): Promise<ExtractionState> {
  const user = await requireUser();
  const file = formData.get("file");
  if (!(file instanceof File)) throw new Error("Choose a PDF or DOCX file.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = detectResumeKind(file.name, file.type, bytes);

  let parsed: ParseResult;
  let template: TemplateProfilePayload;
  let pageCount: number | null = null;

  if (kind === "pdf") {
    // pdf.js transfers (detaches) the ArrayBuffer it is handed to its worker, so we
    // must parse a *copy*. Parsing `bytes` directly empties it, and the original file
    // saved below would end up 0 bytes (=> "Failed to load PDF document" in the UI).
    const result = await parsePdfResume(bytes.slice());
    parsed = result.parsed;
    template = result.template;
    pageCount = result.pageCount;
  } else {
    const result = await parseDocxResume(bytes);
    parsed = result.parsed;
    template = result.template;
  }

  const storagePath = await saveUserFile(user.id, `originals/${Date.now()}-${file.name}`, Buffer.from(bytes));
  const document = await prisma.resumeDocument.create({
    data: {
      userId: user.id,
      filename: file.name,
      mimeType: file.type || (kind === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
      storagePath,
      kind: "original",
      pageCount,
    },
  });

  await prisma.templateProfile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      payload: template as Prisma.InputJsonValue,
      limitations: template.limitations,
    },
    update: { payload: template as Prisma.InputJsonValue, limitations: template.limitations },
  });

  return { documentId: document.id, parsed, limitations: parsed.limitations };
}

export async function confirmExtractionAction(input: {
  profile: ParseResult["profile"];
  entities: ParseResult["entities"];
}) {
  const user = await requireUser();
  await prisma.careerProfile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...input.profile },
    update: { ...input.profile },
  });

  await prisma.careerEntity.deleteMany({
    where: { userId: user.id, source: SourceKind.upload },
  });

  for (const entity of input.entities) {
    if (!entity.title.trim()) continue;
    await prisma.careerEntity.create({
      data: {
        userId: user.id,
        type: entity.type as EntityType,
        title: entity.title,
        description: entity.description,
        organization: entity.organization,
        location: entity.location,
        startDate: entity.startDate,
        endDate: entity.endDate,
        evidenceUrl: entity.evidenceUrl,
        source: SourceKind.upload,
        approvalStatus: ApprovalStatus.approved,
        verificationStatus: "unverified",
        includeInResume: true,
        metadata: (entity.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
  }

  revalidatePath("/app");
}

export async function generateMasterAction() {
  const user = await requireUser();
  const result = await generateResumeVersion({ userId: user.id });
  revalidatePath("/app");
  return {
    versionId: result.version.id,
    number: result.version.number,
    atsScore: result.ats.score,
    limitations: result.limitations,
    dropped: result.fit.drops.map((d) => d.title),
  };
}

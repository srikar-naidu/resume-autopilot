import { prisma } from "@/lib/db";
import { rankEntities, planOnePageFit, type RankedEntity } from "@/lib/engine/rank";
import { renderResumePdf, validatePdf } from "@/lib/render/pdf";
import { overlayResumePdf, type LineRewrite } from "@/lib/render/overlay";
import { buildManualAppends } from "@/lib/render/manual";
import { analyzeResume } from "@/lib/ats/score";
import { readUserFile, saveUserFile } from "@/lib/storage";
import { defaultTemplateProfile, templateProfileSchema, type TemplateProfilePayload } from "@/lib/template/schema";
import { openSourceLineSegments, topOrgContributions } from "@/lib/github/types";
import {
  ApprovalStatus,
  EntityType,
  SourceKind,
  VersionKind,
  type CareerProfile,
  type Prisma,
} from "@prisma/client";

type Rendered = { bytes: Uint8Array; pageCount: number; text: string; limitations: string[] };

/**
 * Prefer editing the user's uploaded resume *in place* — its layout, fonts and
 * sections survive untouched and only the GitHub open-source line is refreshed.
 * Falls back to a full reconstruction when no usable original exists.
 */
async function renderResume(
  userId: string,
  profile: CareerProfile,
  template: TemplateProfilePayload,
  entities: RankedEntity[],
): Promise<Rendered> {
  const edited = await editOriginalInPlace(userId, template);
  if (edited) return edited;
  return renderResumePdf({ profile, template, entities });
}

async function editOriginalInPlace(
  userId: string,
  template: TemplateProfilePayload,
): Promise<Rendered | null> {
  const original = await prisma.resumeDocument.findFirst({
    where: { userId, kind: "original" },
    orderBy: { createdAt: "desc" },
  });
  if (!original) return null;

  let originalBytes: Buffer;
  try {
    originalBytes = await readUserFile(original.storagePath, userId);
  } catch {
    return null;
  }
  if (originalBytes.length === 0) return null; // pre-fix uploads were saved 0 bytes

  const prs = await prisma.mergedPullRequest.findMany({
    where: { userId },
    select: { ownerType: true, orgLogin: true },
  });
  const openSource = openSourceLineSegments(topOrgContributions(prs, 3));

  const manual = await prisma.careerEntity.findMany({
    where: {
      userId,
      approvalStatus: ApprovalStatus.approved,
      includeInResume: true,
      OR: [{ source: SourceKind.manual }, { source: SourceKind.github, type: EntityType.SKILL }],
    },
    select: { type: true, title: true },
  });
  const appends = buildManualAppends(template, manual);

  const rewrites: LineRewrite[] = [
    { match: /^[•\-*]\s*open source:/i, replace: () => (openSource.length ? openSource : null) },
  ];

  try {
    const { bytes, pageCount, text } = await overlayResumePdf(originalBytes, rewrites, appends);
    if (pageCount !== 1) return null;
    return { bytes, pageCount, text, limitations: ["ORIGINAL_RESUME_EDITED"] };
  } catch {
    return null;
  }
}

export async function generateResumeVersion(opts: {
  userId: string;
  kind?: VersionKind;
  jobTargetId?: string;
  jobKeywords?: string[];
}) {
  const profile = await prisma.careerProfile.findUnique({ where: { userId: opts.userId } });
  if (!profile) throw new Error("Confirm a career record before generating a resume.");

  const templateRow = await prisma.templateProfile.findUnique({ where: { userId: opts.userId } });
  const parsed = templateRow ? templateProfileSchema.safeParse(templateRow.payload) : null;
  const template = parsed?.success ? parsed.data : defaultTemplateProfile(["MISSING_TEMPLATE_PROFILE"]);

  const entities = await prisma.careerEntity.findMany({ where: { userId: opts.userId } });
  const ranked = rankEntities(entities, profile.targetRole);
  const fit = planOnePageFit(ranked, 14);

  const rendered = await renderResume(opts.userId, profile, template, fit.keep);

  const validation = await validatePdf(rendered.bytes, profile.fullName);
  if (!validation.ok) {
    throw new Error("Export blocked: the resume is not exactly one page after fitting.");
  }

  const ats = analyzeResume({
    extractedText: rendered.text,
    pageCount: rendered.pageCount,
    email: profile.email,
    phone: profile.phone,
    headings: template.sections.map((s) => s.heading),
    skills: fit.keep.filter((e) => e.type === "SKILL").map((e) => e.title),
    jobKeywords: opts.jobKeywords,
    hasSelectableText: true,
    evidenceCount: fit.keep.filter((e) => e.evidenceUrl).length,
    dates: fit.keep.flatMap((e) => [e.startDate, e.endDate]),
  });

  const last = await prisma.resumeVersion.findFirst({
    where: { userId: opts.userId },
    orderBy: { number: "desc" },
  });
  const number = (last?.number ?? 0) + 1;
  const storagePath = await saveUserFile(
    opts.userId,
    `versions/resume-v${number}.pdf`,
    Buffer.from(rendered.bytes),
  );

  const snapshot = {
    entityIds: fit.keep.map((e) => e.id),
    droppedIds: fit.drops.map((e) => e.id),
    actions: fit.actions,
    ats,
    limitations: rendered.limitations,
  };

  const version = await prisma.resumeVersion.create({
    data: {
      userId: opts.userId,
      number,
      kind: opts.kind ?? VersionKind.MASTER,
      storagePath,
      atsScore: ats.score,
      snapshot: snapshot as Prisma.InputJsonValue,
      limitations: rendered.limitations,
      jobTargetId: opts.jobTargetId,
    },
  });

  return { version, ats, fit, limitations: rendered.limitations, validation };
}

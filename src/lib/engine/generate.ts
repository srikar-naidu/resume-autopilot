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
  classifyGithubSkillCategory,
  getSkillCategoryFromMetadata,
} from "@/lib/github/skill-suggestions";
import {
  ApprovalStatus,
  EntityType,
  SourceKind,
  VersionKind,
  type CareerProfile,
  type Prisma,
} from "@prisma/client";

type Rendered = {
  bytes: Uint8Array;
  pageCount: number;
  text: string;
  limitations: string[];
  rewritten?: string[];
};

/**
 * Prefer editing the user's uploaded résumé in place, preserving its layout and sections.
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
  requireOverlay = false,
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
    if (requireOverlay) throw new Error("The original résumé could not be read. Re-upload it and try again.");
    return null;
  }
  if (originalBytes.length === 0) {
    if (requireOverlay) throw new Error("The original résumé file is empty. Re-upload it and try again.");
    return null;
  }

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
    select: { type: true, title: true, source: true, metadata: true },
  });
  const appends = buildManualAppends(
    template,
    manual.map((entity) => ({
      type: entity.type,
      title: entity.title,
      skillCategory:
        getSkillCategoryFromMetadata(entity.metadata) ??
        (entity.source === SourceKind.github && entity.type === EntityType.SKILL
          ? classifyGithubSkillCategory(entity.title)
          : undefined),
    })),
  );

  const rewrites: LineRewrite[] = [
    { match: /^[•\-*]\s*open source:/i, replace: () => (openSource.length ? openSource : null) },
  ];

  try {
    const result = await overlayResumePdf(originalBytes, rewrites, appends);
    if (result.pageCount !== 1) {
      if (requireOverlay) throw new Error("The overlay could not preserve the résumé's one-page layout.");
      return null;
    }
    return {
      bytes: result.bytes,
      pageCount: result.pageCount,
      text: result.text,
      rewritten: result.rewritten,
      limitations: ["ORIGINAL_RESUME_EDITED"],
    };
  } catch (error) {
    if (requireOverlay) {
      throw new Error(
        error instanceof Error ? `The original résumé could not be overlaid: ${error.message}` : "The original résumé could not be overlaid.",
      );
    }
    return null;
  }
}

export async function generateResumeVersion(opts: {
  userId: string;
  kind?: VersionKind;
  jobTargetId?: string;
  jobKeywords?: string[];
  overlayOnly?: boolean;
  overlayExpectedText?: string;
}) {
  const profile = await prisma.careerProfile.findUnique({ where: { userId: opts.userId } });
  if (!profile) throw new Error("Confirm a career record before generating a resume.");

  const templateRow = await prisma.templateProfile.findUnique({ where: { userId: opts.userId } });
  const parsed = templateRow ? templateProfileSchema.safeParse(templateRow.payload) : null;
  const template = parsed?.success ? parsed.data : defaultTemplateProfile(["MISSING_TEMPLATE_PROFILE"]);

  const entities = await prisma.careerEntity.findMany({ where: { userId: opts.userId } });
  const ranked = rankEntities(entities, profile.targetRole);
  const fit = planOnePageFit(ranked, 14);

  const rendered = opts.overlayOnly
    ? await editOriginalInPlace(opts.userId, template, true)
    : await renderResume(opts.userId, profile, template, fit.keep);
  if (!rendered) throw new Error("An overlay-only version requires a usable original résumé PDF.");
  const expectedOverlayText = opts.overlayExpectedText?.toLowerCase();
  if (expectedOverlayText && !rendered.rewritten?.some((line) => line.toLowerCase().includes(expectedOverlayText))) {
    throw new Error("The skill could not be placed in a matching Skills section in your résumé.");
  }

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

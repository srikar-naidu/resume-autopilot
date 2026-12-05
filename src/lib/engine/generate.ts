import { prisma } from "@/lib/db";
import { rankEntities, planOnePageFit } from "@/lib/engine/rank";
import { renderResumePdf, validatePdf } from "@/lib/render/pdf";
import { analyzeResume } from "@/lib/ats/score";
import { saveUserFile } from "@/lib/storage";
import { defaultTemplateProfile, templateProfileSchema } from "@/lib/template/schema";
import { VersionKind, type Prisma } from "@prisma/client";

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

  const rendered = await renderResumePdf({
    profile,
    template,
    entities: fit.keep,
  });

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

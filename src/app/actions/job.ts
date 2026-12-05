"use server";

import { revalidatePath } from "next/cache";
import { VersionKind } from "@prisma/client";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { generateResumeVersion } from "@/lib/engine/generate";

function keywordsFromJd(text: string) {
  const stop = new Set(["and", "the", "with", "for", "you", "our", "are", "this", "that", "will", "from", "have", "job"]);
  const counts = new Map<string, number>();
  for (const raw of text.toLowerCase().split(/[^a-z0-9+#.]/)) {
    if (raw.length < 3 || stop.has(raw)) continue;
    counts.set(raw, (counts.get(raw) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 24)
    .map(([w]) => w);
}

export async function tailorResumeAction(description: string, title = "") {
  const user = await requireUser();
  const requirements = keywordsFromJd(description);
  const approvedSkills = await prisma.careerEntity.findMany({
    where: { userId: user.id, type: "SKILL", approvalStatus: "approved" },
  });
  const allowed = new Set(approvedSkills.map((s) => s.title.toLowerCase()));
  const matched = requirements.filter((k) => [...allowed].some((s) => s.includes(k) || k.includes(s)));

  const job = await prisma.jobTarget.create({
    data: {
      userId: user.id,
      title: title || "Untitled role",
      description,
      requirements: { keywords: requirements, matchedFromRecord: matched },
    },
  });

  const result = await generateResumeVersion({
    userId: user.id,
    kind: VersionKind.JOB,
    jobTargetId: job.id,
    jobKeywords: matched,
  });

  revalidatePath("/app");
  return {
    jobId: job.id,
    versionId: result.version.id,
    matched,
    ignoredKeywords: requirements.filter((k) => !matched.includes(k)),
    atsScore: result.ats.score,
  };
}

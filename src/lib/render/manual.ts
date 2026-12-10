import type { SectionAppend } from "@/lib/render/overlay";
import type { TemplateProfilePayload } from "@/lib/template/schema";

/** Which resume section each hand-typed entity type belongs to. */
const SECTION_FOR_TYPE: Record<string, string> = {
  SKILL: "skills",
  PROJECT: "projects",
  EXPERIENCE: "experience",
  EDUCATION: "education",
  ACHIEVEMENT: "achievements",
  CONTRIBUTION: "achievements",
  CERTIFICATION: "certifications",
  LEADERSHIP: "leadership",
  COURSE: "courses",
};

function headingPattern(heading: string): RegExp {
  return new RegExp(`^\\s*${heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "i");
}

/**
 * Turn hand-typed career entries (Resume editor → "Add by hand") into overlay append rules.
 * Each entry is appended onto the last line of its target section — a new skill lands on the
 * Skills line, a new achievement on the final bullet, and so on. Sections the resume does not
 * have are skipped, so nothing is inserted and the original layout is always preserved.
 */
export function buildManualAppends(
  template: TemplateProfilePayload,
  entries: { type: string; title: string }[],
): SectionAppend[] {
  const bySection = new Map<string, string[]>();
  for (const entry of entries) {
    const sectionId = SECTION_FOR_TYPE[entry.type];
    const title = entry.title?.trim();
    if (!sectionId || !title) continue;
    const titles = bySection.get(sectionId) ?? [];
    titles.push(title);
    bySection.set(sectionId, titles);
  }

  const appends: SectionAppend[] = [];
  for (const [sectionId, titles] of bySection) {
    const spec = template.sections.find((s) => s.id === sectionId);
    if (!spec?.heading) continue;
    const separator = sectionId === "skills" ? " · " : ` ${template.layout.bulletGlyph} `;
    appends.push({
      heading: headingPattern(spec.heading),
      segments: [{ text: separator + titles.join(separator) }],
    });
  }
  return appends;
}

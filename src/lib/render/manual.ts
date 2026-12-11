import type { SectionAppend } from "@/lib/render/overlay";
import { isGithubSkillCategory, type GithubSkillCategory } from "@/lib/github/skill-suggestions";
import type { TemplateProfilePayload } from "@/lib/template/schema";

/** Which resume section each explicitly approved entity type belongs to. */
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
 * Turn explicitly approved career entries into overlay append rules. Categorized skills target
 * their matching line within Skills; missing categories are added to the first content line.
 * Sections the resume does not have are skipped, so the original layout is preserved.
 */
export function buildManualAppends(
  template: TemplateProfilePayload,
  entries: { type: string; title: string; skillCategory?: string }[],
): SectionAppend[] {
  const bySection = new Map<string, string[]>();
  const categorizedSkills = new Map<GithubSkillCategory, string[]>();
  for (const entry of entries) {
    const sectionId = SECTION_FOR_TYPE[entry.type];
    const title = entry.title?.trim();
    if (!sectionId || !title) continue;
    if (entry.type === "SKILL" && isGithubSkillCategory(entry.skillCategory)) {
      const titles = categorizedSkills.get(entry.skillCategory) ?? [];
      titles.push(title);
      categorizedSkills.set(entry.skillCategory, titles);
      continue;
    }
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

  const skillSection = template.sections.find((section) => section.id === "skills");
  if (skillSection?.heading) {
    const sectionEndings = template.sections
      .filter((section) => section.id !== "skills" && section.heading)
      .map((section) => headingPattern(section.heading));
    for (const [category, titles] of categorizedSkills) {
      const escapedCategory = category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      appends.push({
        heading: headingPattern(skillSection.heading),
        lineMatch: new RegExp(`^\\s*${escapedCategory}\\s*:`, "i"),
        sectionEndings,
        segments: [{ text: `, ${titles.join(", ")}` }],
        fallbackSegments: [{ text: ` · ${category}: ${titles.join(", ")}` }],
      });
    }
  }
  return appends;
}

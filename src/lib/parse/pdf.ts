import { extractText, getDocumentProxy } from "unpdf";
import { defaultTemplateProfile, type TemplateProfilePayload } from "@/lib/template/schema";
import { parseResumeText, type ParseResult } from "@/lib/parse/text-extract";

export async function parsePdfResume(bytes: Uint8Array): Promise<{
  parsed: ParseResult;
  template: TemplateProfilePayload;
  pageCount: number;
}> {
  const pdf = await getDocumentProxy(bytes);
  const { text, totalPages } = await extractText(pdf, { mergePages: true });
  const raw = Array.isArray(text) ? text.join("\n") : text;
  const parsed = parseResumeText(raw || "");
  const limitations = [...parsed.limitations];
  if (!raw || raw.replace(/\s/g, "").length < 40) {
    limitations.push("SCANNED_IMAGE");
  }
  limitations.push("PDF_LAYOUT_RECONSTRUCTED");

  const template = defaultTemplateProfile(limitations);
  if (parsed.sectionOrder.length) {
    const headingMap: Record<string, string> = {
      education: "Education",
      experience: "Experience",
      projects: "Projects",
      skills: "Skills",
      achievements: "Achievements",
      certifications: "Certifications",
      leadership: "Leadership",
      courses: "Coursework",
    };
    template.sections = parsed.sectionOrder.map((id, order) => ({
      id,
      heading: headingMap[id] ?? id,
      order: order + 1,
    }));
  }
  parsed.limitations = limitations;
  return { parsed, template, pageCount: totalPages };
}

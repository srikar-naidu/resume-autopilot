import JSZip from "jszip";
import mammoth from "mammoth";
import { defaultTemplateProfile, type TemplateProfilePayload } from "@/lib/template/schema";
import { parseResumeText, type ParseResult } from "@/lib/parse/text-extract";

export async function parseDocxResume(bytes: Uint8Array): Promise<{
  parsed: ParseResult;
  template: TemplateProfilePayload;
}> {
  const zip = await JSZip.loadAsync(bytes);
  for (const name of Object.keys(zip.files)) {
    if (name.includes("..") || name.startsWith("/")) {
      throw new Error("DOCX archive contains unsafe paths.");
    }
  }

  const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
  const parsed = parseResumeText(result.value || "");
  const limitations = [...parsed.limitations, "DOCX_STYLES_SAMPLED"];

  let primaryFont = "Times-Roman";
  const styles = await zip.file("word/styles.xml")?.async("string");
  const fontMatch = styles?.match(/w:ascii="([^"]+)"/);
  if (fontMatch?.[1]) primaryFont = fontMatch[1];

  const template = defaultTemplateProfile(limitations);
  template.fonts.primary = primaryFont;
  template.fonts.fallback = [primaryFont, "Times-Roman", "Georgia", "serif"];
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
  return { parsed, template };
}

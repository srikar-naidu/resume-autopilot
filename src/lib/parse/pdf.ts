import { extractText, getDocumentProxy } from "unpdf";
import { defaultTemplateProfile, type TemplateProfilePayload } from "@/lib/template/schema";
import { parseResumeText, type ParseResult, type ParsedLink } from "@/lib/parse/text-extract";

/**
 * Recover hyperlinks that exist only as PDF link annotations.
 * The visible text of a link (its anchor) is matched back to the annotation by vertical overlap.
 */
async function extractLinkAnnotations(pdf: Awaited<ReturnType<typeof getDocumentProxy>>): Promise<ParsedLink[]> {
  const links: ParsedLink[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const annotations = (await page.getAnnotations()).filter(
      (a) => a?.subtype === "Link" && typeof a.url === "string" && a.url,
    );
    if (!annotations.length) continue;

    const content = await page.getTextContent();
    const items = content.items
      .filter((it): it is Extract<typeof it, { str: string }> => "str" in it && it.str.trim().length > 0)
      .map((it) => ({ str: it.str, y: it.transform[5], h: it.height || 10 }));

    for (const annotation of annotations) {
      const rect: number[] = annotation.rect ?? [];
      const middle = (rect[1] + rect[3]) / 2;
      const anchor = items
        .filter((it) => it.y - it.h <= middle && it.y + it.h >= middle)
        .map((it) => it.str)
        .join("");
      links.push({ url: annotation.url as string, anchor });
    }
  }
  return links;
}

export async function parsePdfResume(bytes: Uint8Array): Promise<{
  parsed: ParseResult;
  template: TemplateProfilePayload;
  pageCount: number;
}> {
  const pdf = await getDocumentProxy(bytes);
  const { text, totalPages } = await extractText(pdf, { mergePages: true });
  const raw = Array.isArray(text) ? text.join("\n") : text;
  const links = await extractLinkAnnotations(pdf);
  const parsed = parseResumeText(raw || "", links);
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

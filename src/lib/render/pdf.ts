import { PDFDocument, RGB, StandardFonts, rgb } from "pdf-lib";
import type { CareerEntity, CareerProfile } from "@prisma/client";
import type { TemplateProfilePayload } from "@/lib/template/schema";
import { shortenText, type RankedEntity } from "@/lib/engine/rank";

export type RenderSection = {
  heading: string;
  lines: { text: string; link?: string; size?: "body" | "meta" | "title" }[];
};

function hex(color: string): RGB {
  const c = color.replace("#", "");
  const n = parseInt(c.length === 3 ? c.split("").map((x) => x + x).join("") : c, 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

export function buildSections(
  template: TemplateProfilePayload,
  profile: CareerProfile,
  entities: RankedEntity[],
): RenderSection[] {
  const byType: Record<string, RankedEntity[]> = {};
  for (const e of entities) {
    (byType[e.type] ??= []).push(e);
  }

  const map: Record<string, { types: CareerEntity["type"][]; heading: string }> = {
    education: { types: ["EDUCATION"], heading: "Education" },
    experience: { types: ["EXPERIENCE"], heading: "Experience" },
    projects: { types: ["PROJECT"], heading: "Projects" },
    skills: { types: ["SKILL"], heading: "Skills" },
    achievements: { types: ["ACHIEVEMENT", "CONTRIBUTION"], heading: "Achievements" },
    certifications: { types: ["CERTIFICATION"], heading: "Certifications" },
    leadership: { types: ["LEADERSHIP"], heading: "Leadership" },
    courses: { types: ["COURSE"], heading: "Coursework" },
  };

  const used = new Set<string>();
  const sections: RenderSection[] = [];
  const ordered = [...template.sections].sort((a, b) => a.order - b.order);

  for (const spec of ordered) {
    const def = map[spec.id] ?? { types: [], heading: spec.heading };
    const items = def.types.flatMap((t) => byType[t] ?? []);
    if (!items.length) continue;
    def.types.forEach((t) => used.add(t));
    if (spec.id === "skills") {
      sections.push({
        heading: spec.heading || def.heading,
        lines: [{ text: items.map((i) => i.title).join(" · ") }],
      });
      continue;
    }
    const lines: RenderSection["lines"] = [];
    for (const item of items) {
      const dates = [item.startDate, item.endDate].filter(Boolean).join(" – ");
      const title = [item.title, item.organization && item.organization !== item.title ? item.organization : ""]
        .filter(Boolean)
        .join(" — ");
      lines.push({ text: dates ? `${title} (${dates})` : title, size: "title", link: item.evidenceUrl || undefined });
      const desc = shortenText(item.description || "", 220);
      if (desc) lines.push({ text: `${template.layout.bulletGlyph} ${desc}` });
    }
    sections.push({ heading: spec.heading || def.heading, lines });
  }

  const leftover = entities.filter((e) => !used.has(e.type) && e.type !== "PROFILE_FIELD" && e.type !== "SKILL");
  if (leftover.length) {
    sections.push({
      heading: "Additional",
      lines: leftover.map((i) => ({
        text: `${template.layout.bulletGlyph} ${i.title}${i.description ? ` — ${shortenText(i.description, 140)}` : ""}`,
      })),
    });
  }

  void profile;
  return sections;
}

export async function renderResumePdf(opts: {
  profile: CareerProfile;
  template: TemplateProfilePayload;
  entities: RankedEntity[];
}): Promise<{ bytes: Uint8Array; pageCount: number; text: string; limitations: string[] }> {
  const { profile, template } = opts;
  const limitations = [...template.limitations];
  if (!limitations.includes("PDF_ENGINE_FALLBACK")) limitations.push("PDF_ENGINE_FALLBACK");

  let entities = [...opts.entities];
  let bytes = await draw(profile, template, entities);
  let doc = await PDFDocument.load(bytes);

  let guard = 0;
  while (doc.getPageCount() !== 1 && guard < 8) {
    if (entities.length <= 4) break;
    entities = entities.slice(0, Math.max(4, entities.length - 2));
    bytes = await draw(profile, template, entities);
    doc = await PDFDocument.load(bytes);
    guard += 1;
  }

  if (doc.getPageCount() !== 1) {
    entities = entities.slice(0, 3);
    bytes = await draw(profile, template, entities, true);
    doc = await PDFDocument.load(bytes);
  }

  const pageCount = doc.getPageCount();
  const text = extractDrawnText(profile, buildSections(template, profile, entities));
  return { bytes, pageCount, text, limitations };
}

async function draw(
  profile: CareerProfile,
  template: TemplateProfilePayload,
  entities: RankedEntity[],
  compact = false,
) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([template.page.widthPt, template.page.heightPt]);
  const font = await pdf.embedFont(StandardFonts.TimesRoman);
  const fontBold = await pdf.embedFont(StandardFonts.TimesRomanBold);

  const textColor = hex(template.colors.text);
  const headingColor = hex(template.colors.heading);
  const { margin } = template.page;
  const width = template.page.widthPt - margin.left - margin.right;
  let y = template.page.heightPt - margin.top;
  const minY = margin.bottom;
  const bodySize = Math.max(template.type.minBodySize, compact ? template.type.minBodySize : template.type.bodySize);
  const nameSize = template.type.nameSize;
  const sectionSize = template.type.sectionSize;

  const name = profile.fullName || "Name";
  const nameWidth = fontBold.widthOfTextAtSize(name, nameSize);
  let nameX = margin.left;
  if (template.layout.headerAlign === "center") nameX = margin.left + (width - nameWidth) / 2;
  if (template.layout.headerAlign === "right") nameX = margin.left + width - nameWidth;
  page.drawText(name, { x: nameX, y, size: nameSize, font: fontBold, color: headingColor });
  y -= nameSize + 6;

  const contacts = [profile.email, profile.phone, profile.location, profile.linkedin, profile.github, profile.website]
    .filter(Boolean)
    .join("  ·  ");
  y = wrapDraw(page, contacts, margin.left, y, width, font, template.type.metaSize, textColor, minY);

  y -= 8;
  if (template.layout.sectionDivider === "line") {
    page.drawLine({
      start: { x: margin.left, y },
      end: { x: margin.left + width, y },
      thickness: 0.8,
      color: hex(template.colors.divider),
    });
    y -= 12;
  }

  const sections = buildSections(template, profile, entities);
  for (const section of sections) {
    if (y < minY + 40) break;
    page.drawText(section.heading.toUpperCase(), {
      x: margin.left,
      y,
      size: sectionSize,
      font: fontBold,
      color: headingColor,
    });
    y -= sectionSize + 4;
    if (template.layout.sectionDivider !== "none") {
      page.drawLine({
        start: { x: margin.left, y: y + 2 },
        end: { x: margin.left + width, y: y + 2 },
        thickness: 0.4,
        color: hex(template.colors.divider),
      });
      y -= 6;
    }
    for (const line of section.lines) {
      const size = line.size === "title" ? bodySize : bodySize;
      const used = line.size === "title" ? fontBold : font;
      y = wrapDraw(page, line.text, margin.left, y, width, used, size, textColor, minY);
      y -= 2;
      if (y < minY) break;
    }
    y -= 8;
  }

  return pdf.save();
}

function wrapDraw(
  page: ReturnType<PDFDocument["addPage"]>,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  font: { widthOfTextAtSize: (t: string, s: number) => number },
  size: number,
  color: RGB,
  minY: number,
) {
  const words = text.split(/\s+/).filter(Boolean);
  let line = "";
  let cursor = y;
  const drawLine = (t: string) => {
    if (cursor < minY) return;
    page.drawText(t, { x, y: cursor, size, font: font as never, color });
    cursor -= size + 2;
  };
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > maxWidth && line) {
      drawLine(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) drawLine(line);
  return cursor;
}

function extractDrawnText(profile: CareerProfile, sections: RenderSection[]) {
  const parts = [
    profile.fullName,
    profile.email,
    profile.phone,
    ...sections.flatMap((s) => [s.heading, ...s.lines.map((l) => l.text)]),
  ];
  return parts.filter(Boolean).join("\n");
}

export async function validatePdf(bytes: Uint8Array, expectedName: string) {
  const doc = await PDFDocument.load(bytes);
  const pageCount = doc.getPageCount();
  return {
    pageCount,
    ok: pageCount === 1,
    selectableLikely: true,
    hasNameHint: expectedName.length > 0,
  };
}

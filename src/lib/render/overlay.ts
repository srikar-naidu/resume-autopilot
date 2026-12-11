import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { extractText, getDocumentProxy } from "unpdf";

/** A run of text drawn with a single weight. Segments of a line share one baseline. */
export type LineSegment = { text: string; bold?: boolean };

/** A single in-place line edit: match a rendered line, return its replacement. */
export type LineRewrite = {
  match: RegExp;
  /**
   * Return the new line — a plain string, or styled segments (e.g. a bold label followed
   * by regular body text) — or null to leave the line untouched.
   */
  replace: (line: string) => string | LineSegment[] | null;
};

/**
 * Append text onto an existing section without inserting a new line. The overlay finds the
 * section by its heading, then appends `segments` to the content line directly beneath it. If
 * the heading is not found the rule is skipped — the original layout is never disturbed.
 */
export type SectionAppend = {
  /** Matches the section heading line (built anchored, e.g. `^\s*Skills\s*$`). */
  heading: RegExp;
  /** Optional content-line match for a category inside the section. */
  lineMatch?: RegExp;
  /** Other section headings used to keep category matching inside this section. */
  sectionEndings?: RegExp[];
  /** Used when a category line is not present; defaults to `segments`. */
  fallbackSegments?: LineSegment[];
  /** Text drawn on the matched content line, or directly beneath the section heading. */
  segments: LineSegment[];
};

type TextItem = { str: string; x: number; y: number; width: number; size: number };
type PositionedLine = { text: string; x: number; y: number; width: number; size: number };

const RIGHT_GUARD = 30;

/** Flatten a replacement (string or segments) to its plain text. */
function segmentText(value: string | LineSegment[]): string {
  return typeof value === "string" ? value : value.map((s) => s.text).join("");
}

/**
 * Edit the user's original PDF *in place*. Unchanged content and layout are preserved;
 * edited lines are covered with a white patch and re-drawn at the same x/baseline using
 * the current Times overlay styling.
 *
 * Returns the rewritten bytes plus the resulting plain text (so the ATS scorer sees the
 * updated line instead of the stale one).
 */
export async function overlayResumePdf(
  originalBytes: Uint8Array,
  rewrites: LineRewrite[],
  appends: SectionAppend[] = [],
): Promise<{ bytes: Uint8Array; pageCount: number; text: string; rewritten: string[] }> {
  const doc = await PDFDocument.load(originalBytes);
  // pdf.js transfers (detaches) the buffer it is given, so hand it a copy.
  const proxy = await getDocumentProxy(new Uint8Array(originalBytes));
  const { text: rawText } = await extractText(proxy, { mergePages: true });
  const originalText = Array.isArray(rawText) ? rawText.join("\n") : rawText;

  const font = await doc.embedFont(StandardFonts.TimesRoman);
  const boldFont = await doc.embedFont(StandardFonts.TimesRomanBold);
  const rewritten: string[] = [];

  for (let p = 1; p <= proxy.numPages; p++) {
    const proxyPage = await proxy.getPage(p);
    const content = await proxyPage.getTextContent();
    const items: TextItem[] = content.items
      .filter((it): it is Extract<typeof it, { str: string }> => "str" in it && it.str.length > 0)
      .map((it) => ({
        str: it.str,
        x: it.transform[4],
        y: it.transform[5],
        width: it.width ?? 0,
        size: Math.hypot(it.transform[2], it.transform[3]) || 10,
      }));

    const page = doc.getPage(p - 1);
    const lines = groupLines(items);
    const appendTargets = resolveAppendTargets(lines.map((l) => l.text), appends);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const rule = rewrites.find((rw) => rw.match.test(line.text));
      const extra = (appendTargets.get(i) ?? []).flatMap(({ appendIndex, fallback }) =>
        fallback ? (appends[appendIndex].fallbackSegments ?? appends[appendIndex].segments) : appends[appendIndex].segments,
      );

      const segments: LineSegment[] = [];
      if (rule) {
        const next = rule.replace(line.text);
        if (next) segments.push(...(typeof next === "string" ? [{ text: next }] : next));
      }
      if (!segments.length) {
        if (!extra.length) continue;
        segments.push({ text: line.text });
      }
      segments.push(...extra);

      const nextText = segmentText(segments);
      if (!nextText || nextText === line.text) continue;

      const size = fitSegments(font, boldFont, segments, line.size, page.getWidth() - line.x - RIGHT_GUARD);
      page.drawRectangle({
        x: line.x - 1.5,
        y: line.y - line.size * 0.28,
        width: line.width + 3,
        height: line.size * 1.15,
        color: rgb(1, 1, 1),
      });
      let cursor = line.x;
      for (const seg of segments) {
        const segFont = seg.bold ? boldFont : font;
        page.drawText(seg.text, { x: cursor, y: line.y, size, font: segFont, color: rgb(0, 0, 0) });
        cursor += segFont.widthOfTextAtSize(seg.text, size);
      }
      rewritten.push(nextText);
    }
  }

  const textLines = originalText.split("\n");
  const appendText = resolveAppendTargets(textLines, appends);
  const text = textLines
    .map((line, i) => {
      const rule = rewrites.find((rw) => rw.match.test(line));
      const next = rule?.replace(line) ?? null;
      const out = (next && segmentText(next)) || line;
      const extra = (appendText.get(i) ?? [])
        .map(({ appendIndex, fallback }) =>
          segmentText(
            fallback
              ? (appends[appendIndex].fallbackSegments ?? appends[appendIndex].segments)
              : appends[appendIndex].segments,
          ),
        )
        .join("");
      return extra ? out + extra : out;
    })
    .join("\n");

  const bytes = await doc.save();
  return { bytes, pageCount: doc.getPageCount(), text, rewritten };
}

/** Group text items into visual lines (same baseline) in reading order. */
function groupLines(items: TextItem[]): PositionedLine[] {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: PositionedLine[] = [];
  for (const it of sorted) {
    const cur = lines[lines.length - 1];
    if (cur && Math.abs(cur.y - it.y) <= 2.5) {
      cur.text += it.str;
      cur.width = Math.max(cur.width, it.x + it.width - cur.x);
      cur.size = Math.max(cur.size, it.size);
    } else {
      lines.push({ text: it.str, x: it.x, y: it.y, width: it.width, size: it.size });
    }
  }
  return lines.map((l) => ({ ...l, text: l.text.replace(/\s+/g, " ").trim() }));
}

/** Shrink the font only if the replacement would otherwise run off the page. */
function fitSegments(regular: PDFFont, bold: PDFFont, segments: LineSegment[], size: number, maxWidth: number) {
  const width = (s: number) =>
    segments.reduce((w, seg) => w + (seg.bold ? bold : regular).widthOfTextAtSize(seg.text, s), 0);
  let s = size;
  while (s > 6 && width(s) > maxWidth) s -= 0.25;
  return s;
}

/**
 * For each append rule, find the content line directly beneath its section heading. Locating
 * the *first* line after the heading needs no knowledge of where the section ends, so other
 * sections' headings are never mistaken for content. A heading with no line below it yields
 * no target, so the rule is quietly skipped.
 */
function resolveAppendTargets(
  texts: string[],
  appends: SectionAppend[],
): Map<number, { appendIndex: number; fallback: boolean }[]> {
  const targets = new Map<number, { appendIndex: number; fallback: boolean }[]>();
  if (!appends.length) return targets;
  for (let headingIndex = 0; headingIndex < texts.length - 1; headingIndex++) {
    for (let appendIndex = 0; appendIndex < appends.length; appendIndex++) {
      const append = appends[appendIndex];
      if (!append.heading.test(texts[headingIndex])) continue;

      let sectionEnd = texts.length;
      for (let i = headingIndex + 1; i < texts.length; i++) {
        if (append.sectionEndings?.some((heading) => heading.test(texts[i]))) {
          sectionEnd = i;
          break;
        }
      }

      let targetIndex = headingIndex + 1;
      let fallback = false;
      if (append.lineMatch) {
        const categoryIndex = texts.findIndex(
          (line, index) => index > headingIndex && index < sectionEnd && append.lineMatch?.test(line),
        );
        if (categoryIndex >= 0) targetIndex = categoryIndex;
        else fallback = true;
      }
      if (targetIndex >= sectionEnd) continue;

      const entries = targets.get(targetIndex) ?? [];
      entries.push({ appendIndex, fallback });
      targets.set(targetIndex, entries);
    }
  }
  return targets;
}

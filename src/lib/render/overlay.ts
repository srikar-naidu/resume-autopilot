import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { extractText, getDocumentProxy } from "unpdf";

/** A single in-place line edit: match a rendered line, return its replacement. */
export type LineRewrite = {
  match: RegExp;
  /** Return the new line text, or null to leave the line untouched. */
  replace: (line: string) => string | null;
};

type TextItem = { str: string; x: number; y: number; width: number; size: number };
type PositionedLine = { text: string; x: number; y: number; width: number; size: number };

const RIGHT_GUARD = 30;

/**
 * Edit the user's original PDF *in place*. Everything — layout, fonts, sections —
 * is preserved; only the lines matched by `rewrites` are covered with a white patch
 * and re-drawn at the same x/baseline/size using Times (matching the resume's serif font).
 *
 * Returns the rewritten bytes plus the resulting plain text (so the ATS scorer sees the
 * updated line instead of the stale one).
 */
export async function overlayResumePdf(
  originalBytes: Uint8Array,
  rewrites: LineRewrite[],
): Promise<{ bytes: Uint8Array; pageCount: number; text: string; rewritten: string[] }> {
  const doc = await PDFDocument.load(originalBytes);
  // pdf.js transfers (detaches) the buffer it is given, so hand it a copy.
  const proxy = await getDocumentProxy(new Uint8Array(originalBytes));
  const { text: rawText } = await extractText(proxy, { mergePages: true });
  const originalText = Array.isArray(rawText) ? rawText.join("\n") : rawText;

  const font = await doc.embedFont(StandardFonts.TimesRoman);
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
    for (const line of groupLines(items)) {
      const rule = rewrites.find((rw) => rw.match.test(line.text));
      if (!rule) continue;
      const next = rule.replace(line.text);
      if (!next || next === line.text) continue;

      const size = fitSize(font, next, line.size, page.getWidth() - line.x - RIGHT_GUARD);
      page.drawRectangle({
        x: line.x - 1.5,
        y: line.y - line.size * 0.28,
        width: line.width + 3,
        height: line.size * 1.15,
        color: rgb(1, 1, 1),
      });
      page.drawText(next, { x: line.x, y: line.y, size, font, color: rgb(0, 0, 0) });
      rewritten.push(next);
    }
  }

  const text = originalText
    .split("\n")
    .map((line) => {
      const rule = rewrites.find((rw) => rw.match.test(line));
      return (rule ? rule.replace(line) : null) || line;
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
function fitSize(font: PDFFont, text: string, size: number, maxWidth: number) {
  let s = size;
  while (s > 6 && font.widthOfTextAtSize(text, s) > maxWidth) s -= 0.25;
  return s;
}

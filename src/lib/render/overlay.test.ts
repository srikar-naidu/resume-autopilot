import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { overlayResumePdf } from "@/lib/render/overlay";

async function onePageWith(line: string) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 792]);
  const font = await doc.embedFont(StandardFonts.TimesRoman);
  page.drawText("P SRIKAR NAIDU", { x: 48, y: 740, size: 14, font });
  page.drawText(line, { x: 48, y: 700, size: 10, font });
  return doc.save();
}

describe("overlay render", () => {
  it("replaces a matched line while keeping the document one page", async () => {
    const original = await onePageWith("• Open source: 52 merged PRs to CoderCops and 3 merged PRs to Kestra");
    const next = "• Open source: 52 merged PRs to Codercops, 2 merged PRs to Kestra Io and 2 merged PRs to Learningequality";

    const result = await overlayResumePdf(original, [
      { match: /^[•\-*]\s*open source:/i, replace: () => next },
    ]);

    expect(result.pageCount).toBe(1);
    expect(result.rewritten).toEqual([next]);
    expect(result.text).toContain("Learningequality");
    expect(result.text).not.toContain("3 merged PRs to Kestra");

    const reloaded = await PDFDocument.load(result.bytes);
    expect(reloaded.getPageCount()).toBe(1);
  });

  it("draws a bold label followed by regular body text", async () => {
    const original = await onePageWith("• Open source: 52 merged PRs to CoderCops and 3 merged PRs to Kestra");
    const result = await overlayResumePdf(original, [
      {
        match: /^[•\-*]\s*open source:/i,
        replace: () => [
          { text: "• " },
          { text: "Open source:", bold: true },
          { text: " 52 merged PRs to CoderCops, 3 merged PRs to Kestra and 2 merged PRs to Learningequality" },
        ],
      },
    ]);

    expect(result.pageCount).toBe(1);
    expect(result.rewritten).toEqual([
      "• Open source: 52 merged PRs to CoderCops, 3 merged PRs to Kestra and 2 merged PRs to Learningequality",
    ]);
    expect(result.text).toContain("2 merged PRs to Learningequality");
  });

  it("leaves unmatched lines untouched", async () => {
    const original = await onePageWith("• Top 10: HackIndia Spark-11 Hackathon");
    const result = await overlayResumePdf(original, [
      { match: /^[•\-*]\s*open source:/i, replace: () => "• Open source: changed" },
    ]);
    expect(result.rewritten).toEqual([]);
    expect(result.text).toContain("HackIndia Spark-11 Hackathon");
  });
});

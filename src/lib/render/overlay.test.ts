import { describe, expect, it } from "vitest";
import { PDFDocument, PDFName, StandardFonts } from "pdf-lib";
import { overlayResumePdf } from "@/lib/render/overlay";

/** Base font names embedded in a PDF, so tests can assert *weight*, not just text. */
async function baseFonts(bytes: Uint8Array): Promise<string[]> {
  const doc = await PDFDocument.load(bytes);
  return doc.context
    .enumerateIndirectObjects()
    .map(([, obj]) => (obj as { get?: (k: PDFName) => unknown }).get?.(PDFName.of("BaseFont")))
    .filter((v): v is PDFName => Boolean(v))
    .map((v) => String(v));
}

async function onePageWith(line: string) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 792]);
  const font = await doc.embedFont(StandardFonts.TimesRoman);
  page.drawText("P SRIKAR NAIDU", { x: 48, y: 740, size: 14, font });
  page.drawText(line, { x: 48, y: 700, size: 10, font });
  return doc.save();
}

async function pageWithSections() {
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 792]);
  const font = await doc.embedFont(StandardFonts.TimesRoman);
  page.drawText("SKILLS", { x: 48, y: 720, size: 11, font });
  page.drawText("Python · TypeScript", { x: 48, y: 704, size: 10, font });
  page.drawText("ACHIEVEMENTS", { x: 48, y: 680, size: 11, font });
  page.drawText("• 1st Place: NOVATHON", { x: 48, y: 664, size: 10, font });
  return doc.save();
}

async function pageWithCategorizedSkills() {
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 792]);
  const font = await doc.embedFont(StandardFonts.TimesRoman);
  page.drawText("SKILLS", { x: 48, y: 720, size: 11, font });
  page.drawText("Languages: Python · TypeScript", { x: 48, y: 704, size: 10, font });
  page.drawText("Frameworks: React", { x: 48, y: 688, size: 10, font });
  page.drawText("ACHIEVEMENTS", { x: 48, y: 664, size: 11, font });
  page.drawText("• 1st Place: NOVATHON", { x: 48, y: 648, size: 10, font });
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

    // The label must be drawn with an actual bold face, not just plain text.
    expect(await baseFonts(result.bytes)).toContain("/Times-Bold");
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

describe("overlay section append", () => {
  it("appends hand-typed text onto the content line beneath the heading", async () => {
    const original = await pageWithSections();
    const result = await overlayResumePdf(original, [], [
      { heading: /^\s*skills\s*$/i, segments: [{ text: " · Rust" }] },
    ]);

    expect(result.pageCount).toBe(1);
    expect(result.rewritten).toEqual(["Python · TypeScript · Rust"]);
    expect(result.text).toContain("Python · TypeScript · Rust");
    // A different section is never disturbed.
    expect(result.text).toContain("• 1st Place: NOVATHON");
    expect(result.text).not.toContain("ACHIEVEMENTS · Rust");
  });

  it("skips an append whose section heading is absent", async () => {
    const original = await onePageWith("• Top 10: HackIndia Spark-11 Hackathon");
    const result = await overlayResumePdf(original, [], [
      { heading: /^\s*skills\s*$/i, segments: [{ text: " · Rust" }] },
    ]);

    expect(result.rewritten).toEqual([]);
    expect(result.text).not.toContain("Rust");
  });

  it("appends a skill to its matching category without changing other lines", async () => {
    const original = await pageWithCategorizedSkills();
    const result = await overlayResumePdf(original, [], [
      {
        heading: /^\s*skills\s*$/i,
        lineMatch: /^\s*languages\s*:/i,
        sectionEndings: [/^\s*achievements\s*$/i],
        segments: [{ text: ", Rust" }],
        fallbackSegments: [{ text: " · Languages: Rust" }],
      },
    ]);

    expect(result.rewritten).toEqual(["Languages: Python · TypeScript, Rust"]);
    expect(result.text).toContain("Frameworks: React");
    expect(result.text).toContain("• 1st Place: NOVATHON");
  });

  it("adds a labeled category to the Skills line when no matching category exists", async () => {
    const original = await pageWithSections();
    const result = await overlayResumePdf(original, [], [
      {
        heading: /^\s*skills\s*$/i,
        lineMatch: /^\s*llm\s*&\s*genai\s*:/i,
        sectionEndings: [/^\s*achievements\s*$/i],
        segments: [{ text: ", LangChain" }],
        fallbackSegments: [{ text: " · LLM & GenAI: LangChain" }],
      },
    ]);

    expect(result.rewritten).toEqual(["Python · TypeScript · LLM & GenAI: LangChain"]);
    expect(result.text).toContain("• 1st Place: NOVATHON");
  });
});

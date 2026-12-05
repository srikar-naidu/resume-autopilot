import { describe, expect, it } from "vitest";
import { analyzeResume } from "@/lib/ats/score";

describe("ATS scoring", () => {
  it("scores higher when contact and page constraints pass", () => {
    const good = analyzeResume({
      extractedText: "Jane Developer\njane@example.com\nExperience\nBuilt a parser\nSkills TypeScript",
      pageCount: 1,
      email: "jane@example.com",
      phone: "555-010-2030",
      headings: ["Experience", "Education", "Projects", "Skills"],
      skills: ["TypeScript"],
      hasSelectableText: true,
      evidenceCount: 3,
      dates: ["2024"],
    });
    const bad = analyzeResume({
      extractedText: "",
      pageCount: 2,
      email: "",
      phone: "",
      headings: [],
      skills: [],
      hasSelectableText: false,
      evidenceCount: 0,
      dates: [],
    });
    expect(good.score).toBeGreaterThan(bad.score);
    expect(good.checks.every((c) => c.improve.length > 0)).toBe(true);
  });
});

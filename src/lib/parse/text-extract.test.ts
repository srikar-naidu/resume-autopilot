import { describe, expect, it } from "vitest";
import { parseResumeText } from "@/lib/parse/text-extract";

const SAMPLE = `
Jane Developer
jane@example.com | 555-010-2030 | Austin, TX
https://github.com/jane

Education
University of Example — B.S. Computer Science
2019 – 2023

Experience
Acme Labs — Software Engineer
2024 – Present
- Built internal billing tools with TypeScript

Projects
Healthcare platform
- Next.js and Supabase patient intake

Skills
TypeScript, Next.js, PostgreSQL
`;

describe("parseResumeText", () => {
  it("extracts contact and sections", () => {
    const parsed = parseResumeText(SAMPLE);
    expect(parsed.profile.email).toBe("jane@example.com");
    expect(parsed.profile.fullName).toContain("Jane");
    expect(parsed.entities.some((e) => e.type === "SKILL" && e.title === "TypeScript")).toBe(true);
    expect(parsed.entities.some((e) => e.type === "EXPERIENCE")).toBe(true);
    expect(parsed.sectionOrder).toContain("education");
  });
});

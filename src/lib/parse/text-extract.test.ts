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

  it("splits bulleted entries without blank lines and keeps wrapped bullets together", () => {
    const text = [
      "Projects",
      "Alpha Platform [Live]",
      "• Built a platform connecting learners and",
      "industry partners.",
      "Beta Agent [GitHub]",
      "• Engineered an autonomous agent",
    ].join("\n");
    const projects = parseResumeText(text).entities.filter((e) => e.type === "PROJECT");
    expect(projects.map((p) => p.title)).toEqual(["Alpha Platform [Live]", "Beta Agent [GitHub]"]);
  });

  it("captures a City, Country location from the contact block", () => {
    const text = [
      "P SRIKAR NAIDU",
      "GenAI Developer | Python • Full-Stack Development",
      "Hyderabad, India | +91 7989234804 | nsrikar24@gmail.com",
      "LinkedIn | GitHub",
      "",
      "Skills",
      "TypeScript",
    ].join("\n");
    expect(parseResumeText(text).profile.location).toBe("Hyderabad, India");
  });

  it("recovers evidence URLs from PDF link annotations", () => {
    const text = [
      "Projects",
      "Rubix AI: Career Platform [Live]",
      "• Built an AI career platform",
      "Stack: Next.js, Supabase",
      "AccessDiff: Accessibility Copilot [GitHub]",
      "• Engineered a diff analyzer",
    ].join("\n");
    const links = [
      { url: "https://rubix.example.com", anchor: "Rubix AI: Career Platform[Live]" },
      { url: "https://github.com/jane/AccessDiff", anchor: "AccessDiff: Accessibility Copilot[GitHub]" },
    ];
    const projects = parseResumeText(text, links).entities.filter((e) => e.type === "PROJECT");
    expect(projects.map((p) => p.title)).toEqual([
      "Rubix AI: Career Platform [Live]",
      "AccessDiff: Accessibility Copilot [GitHub]",
    ]);
    expect(projects[0].evidenceUrl).toBe("https://rubix.example.com");
    expect(projects[1].evidenceUrl).toBe("https://github.com/jane/AccessDiff");
  });
});

import { describe, expect, it } from "vitest";
import { buildManualAppends } from "@/lib/render/manual";
import { defaultTemplateProfile } from "@/lib/template/schema";

const template = defaultTemplateProfile();

describe("buildManualAppends", () => {
  it("groups skills onto the Skills line and others onto their own section", () => {
    const appends = buildManualAppends(template, [
      { type: "SKILL", title: "Rust" },
      { type: "SKILL", title: "Go" },
      { type: "ACHIEVEMENT", title: "Won XYZ" },
    ]);

    const skills = appends.find((a) => a.heading.test("Skills"));
    const achievements = appends.find((a) => a.heading.test("Achievements"));

    expect(skills?.segments).toEqual([{ text: " · Rust · Go" }]);
    expect(achievements?.segments).toEqual([{ text: " • Won XYZ" }]);
    // The heading match is anchored, so content lines never trigger an append.
    expect(skills?.heading.test("Skills and tools")).toBe(false);
  });

  it("skips entries whose section the resume does not have, and blank titles", () => {
    const appends = buildManualAppends(template, [
      { type: "CERTIFICATION", title: "AWS Certified" },
      { type: "SKILL", title: "   " },
    ]);
    expect(appends).toEqual([]);
  });
});

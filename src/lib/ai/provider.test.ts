import { describe, expect, it } from "vitest";
import { heuristicExtract, stripInventedDigits } from "@/lib/ai/provider";

describe("inbox extraction", () => {
  it("does not treat project tech as auto-approved skills", () => {
    const extracted = heuristicExtract(
      "I won first place at a college hackathon. We built a healthcare platform using Next.js and Supabase.",
    );
    expect(extracted.entityType).toBe("ACHIEVEMENT");
    expect(extracted.technologies.join(" ")).toMatch(/Next/i);
  });

  it("strips digits not present in the source", () => {
    const out = stripInventedDigits(
      { suggestedBullet: "Increased revenue 40% and reached 10000 users" },
      "I shipped a dashboard for the clinic",
    );
    expect(out.suggestedBullet).not.toMatch(/40/);
    expect(out.suggestedBullet).not.toMatch(/10000/);
  });
});

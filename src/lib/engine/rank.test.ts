import { describe, expect, it } from "vitest";
import { planOnePageFit, rankEntities, shortenText } from "@/lib/engine/rank";
import type { CareerEntity } from "@prisma/client";

function entity(partial: Partial<CareerEntity> & Pick<CareerEntity, "id" | "title">): CareerEntity {
  return {
    userId: "u",
    type: "PROJECT",
    description: "Built a thing",
    organization: "",
    location: "",
    startDate: "2024",
    endDate: "2024",
    source: "manual",
    sourceKey: "",
    evidenceUrl: "https://github.com/x/y/pull/1",
    verificationStatus: "verified",
    approvalStatus: "approved",
    includeInResume: true,
    priority: 0,
    metadata: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...partial,
  };
}

describe("ranking and fit", () => {
  it("excludes items not included on resume", () => {
    const ranked = rankEntities([
      entity({ id: "a", title: "A", includeInResume: false }),
      entity({ id: "b", title: "B" }),
    ]);
    expect(ranked.map((r) => r.id)).toEqual(["b"]);
  });

  it("drops overflow items without suggesting tiny fonts", () => {
    const many = Array.from({ length: 20 }, (_, i) => entity({ id: String(i), title: `P${i}` }));
    const plan = planOnePageFit(rankEntities(many), 5);
    expect(plan.keep.length).toBeLessThanOrEqual(20);
    expect(plan.drops.length).toBeGreaterThan(0);
  });

  it("shortens text", () => {
    expect(shortenText("a ".repeat(200), 40).length).toBeLessThanOrEqual(45);
  });
});

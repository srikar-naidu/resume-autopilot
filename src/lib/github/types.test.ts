import { describe, expect, it } from "vitest";
import {
  formatOpenSourceLine,
  groupKeyForOwner,
  openSourceLineSegments,
  orgGroups,
  topOrgContributions,
} from "@/lib/github/types";

describe("GitHub org grouping", () => {
  it("separates org, personal, and other-user owners", () => {
    expect(groupKeyForOwner("acme", "Organization", "dev")).toBe("org:acme");
    expect(groupKeyForOwner("dev", "User", "dev")).toBe("personal");
    expect(groupKeyForOwner("alice", "User", "dev")).toBe("user:alice");
  });

  it("counts unique groups", () => {
    const groups = orgGroups([
      { groupKey: "org:acme", orgLogin: "acme", htmlUrl: "https://github.com/acme/r/pull/1" },
      { groupKey: "org:acme", orgLogin: "acme", htmlUrl: "https://github.com/acme/r/pull/2" },
      { groupKey: "personal", orgLogin: "dev", htmlUrl: "https://github.com/dev/r/pull/1" },
    ]);
    expect(groups.find((g) => g.key === "org:acme")?.count).toBe(2);
    expect(groups.find((g) => g.key === "personal")?.count).toBe(1);
  });
});

describe("open-source summary line", () => {
  it("keeps only organizations, ranks by count and returns the top three", () => {
    const prs = [
      ...Array.from({ length: 52 }, () => ({ ownerType: "Organization", orgLogin: "codercops" })),
      ...Array.from({ length: 3 }, () => ({ ownerType: "Organization", orgLogin: "kestra-io" })),
      ...Array.from({ length: 2 }, () => ({ ownerType: "Organization", orgLogin: "learningequality" })),
      ...Array.from({ length: 1 }, () => ({ ownerType: "Organization", orgLogin: "lingdojo" })),
      ...Array.from({ length: 7 }, () => ({ ownerType: "User", orgLogin: "srikar-naidu" })),
      ...Array.from({ length: 6 }, () => ({ ownerType: "User", orgLogin: "kachamsiddarth" })),
    ];
    const top = topOrgContributions(prs, 3);
    expect(top.map((o) => o.login)).toEqual(["codercops", "kestra-io", "learningequality"]);
    expect(top.every((o) => o.count > 0)).toBe(true);
  });

  it("formats the line like the resume does", () => {
    expect(
      formatOpenSourceLine([
        { label: "CoderCops", count: 52 },
        { label: "Kestra", count: 3 },
      ]),
    ).toBe("Open source: 52 merged PRs to CoderCops and 3 merged PRs to Kestra");
    expect(
      formatOpenSourceLine([
        { label: "CoderCops", count: 52 },
        { label: "Kestra", count: 3 },
        { label: "Learning Equality", count: 2 },
      ]),
    ).toBe("Open source: 52 merged PRs to CoderCops, 3 merged PRs to Kestra and 2 merged PRs to Learning Equality");
    expect(formatOpenSourceLine([])).toBe("");
  });

  it("styles the 'Open source' label as the only bold segment", () => {
    const segments = openSourceLineSegments([
      { label: "CoderCops", count: 52 },
      { label: "Kestra", count: 3 },
    ]);
    expect(segments.map((s) => s.text).join("")).toBe(
      "• Open source: 52 merged PRs to CoderCops and 3 merged PRs to Kestra",
    );
    expect(segments.filter((s) => s.bold).map((s) => s.text)).toEqual(["Open source:"]);
    expect(openSourceLineSegments([])).toEqual([]);
  });
});

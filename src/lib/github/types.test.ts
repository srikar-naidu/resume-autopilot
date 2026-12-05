import { describe, expect, it } from "vitest";
import { groupKeyForOwner, orgGroups } from "@/lib/github/types";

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

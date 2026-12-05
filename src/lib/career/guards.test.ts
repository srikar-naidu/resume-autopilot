import { describe, expect, it } from "vitest";
import { assertExplicitProfileEdit, isFixedKey } from "@/lib/career/guards";

describe("fixed fields", () => {
  it("recognizes fixed keys", () => {
    expect(isFixedKey("fullName")).toBe(true);
    expect(isFixedKey("title")).toBe(false);
  });

  it("rejects entity-patch path for profile edits", () => {
    expect(() => assertExplicitProfileEdit("entity-patch")).toThrow();
    expect(() => assertExplicitProfileEdit("profile-form")).not.toThrow();
  });
});
